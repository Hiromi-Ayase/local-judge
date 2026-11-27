export interface CheckerRequest {
  module: WebAssembly.Module;
  input: string;
  output: string;
  expected: string;
}

export type CheckerReply = { accepted: boolean } | { error: string };

export async function loadChecker(path: string, signal: AbortSignal) {
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`, {
    signal,
  });
  if (!response.ok)
    throw Error(`Cannot load ${path} (HTTP ${response.status}).`);
  const module = await WebAssembly.compile(await response.arrayBuffer());
  return (input: string, output: string, expected: string) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("./checker.worker.ts", import.meta.url), {
      type: "module",
    });
    let abort: () => void;
    const verdict = new Promise<boolean>((resolve, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      worker.onerror = (event) => reject(Error(event.message));
      worker.onmessage = ({ data }: MessageEvent<CheckerReply>) => {
        if ("error" in data) reject(Error(data.error));
        else resolve(data.accepted);
      };
      worker.postMessage({
        module,
        input,
        output,
        expected,
      } satisfies CheckerRequest);
    });
    return verdict.finally(() => {
      signal.removeEventListener("abort", abort);
      worker.terminate();
    });
  };
}
