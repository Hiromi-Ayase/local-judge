import type {
  CaseResult,
  JudgeCase,
  LanguageAdapter,
  Progress,
  SourceFiles,
  TestCase,
} from "./types";

// testlib's token checker (wcmp) treats SP, HT, CR and LF as blanks.
export function matches(actual: string, expected: string): boolean {
  if (actual === expected) return true;
  const a = actual.matchAll(/[^ \t\r\n]+/g),
    b = expected.matchAll(/[^ \t\r\n]+/g);
  while (true) {
    const left = a.next(),
      right = b.next();
    if (left.done || right.done) return left.done === right.done;
    if (left.value[0] !== right.value[0]) return false;
  }
}
export async function loadCase(
  item: JudgeCase,
  signal: AbortSignal,
): Promise<TestCase> {
  if ("input" in item) return item;
  async function read(path: string) {
    const response = await fetch(`${import.meta.env.BASE_URL}${path}`, {
      signal,
    });
    if (!response.ok)
      throw Error(`Cannot load ${path} (HTTP ${response.status}).`);
    if (!path.endsWith(".gz")) return response.text();
    const bytes = new Uint8Array(await response.arrayBuffer());
    // Some hosts already decode .gz files via Content-Encoding.
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b)
      return new TextDecoder().decode(bytes);
    return new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).text();
  }
  const [input, expected] = await Promise.all([
    read(item.inputPath),
    read(item.outputPath),
  ]);
  return { name: item.name, input, expected };
}
function preview(text: string) {
  return text.length <= 4096 ? text : text.slice(0, 4096) + "\n…";
}
export async function judge(
  language: LanguageAdapter,
  files: SourceFiles,
  cases: JudgeCase[],
  timeLimitMs: number,
  signal: AbortSignal,
  progress: (event: Progress) => void,
  onCase: (index: number, result: CaseResult) => void,
  checkerPath?: string,
) {
  signal.throwIfAborted();
  const program = await language.prepare(files, signal, progress);
  try {
    const check = checkerPath
      ? await (await import("./checker")).loadChecker(checkerPath, signal)
      : undefined;
    for (const [index, item] of cases.entries()) {
      signal.throwIfAborted();
      progress({ phase: "running", index, total: cases.length });
      const { input, expected } = await loadCase(item, signal);
      signal.throwIfAborted();
      const expectedBytes = new TextEncoder().encode(expected).length;
      // An alternative valid path can be much longer than the reference path.
      const outputBytes = check
        ? 16 * 1024 * 1024
        : Math.max(
            128 * 1024,
            Math.min(16 * 1024 * 1024, 2 * expectedBytes + 65536),
          );
      const result = await program.runCase(
        input,
        { timeMs: timeLimitMs, outputBytes },
        signal,
      );
      signal.throwIfAborted();
      let status: CaseResult["status"];
      if (result.status === "OK") {
        const accepted = check
          ? await check(input, result.output, expected)
          : matches(result.output, expected);
        status = accepted ? "AC" : "WA";
      } else {
        status = result.status;
      }
      signal.throwIfAborted();
      onCase(index, {
        ...result,
        output: preview(result.output),
        stderr: preview(result.stderr),
        status,
      });
    }
  } finally {
    program.dispose?.();
  }
}
