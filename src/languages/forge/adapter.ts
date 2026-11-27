import type { BuildResult, Engine, RunResult } from "@wasm-oj/browser";
import {
  JudgeError,
  type ExecutionResult,
  type LanguageAdapter,
} from "../../judge/types";
import type { ForgeLanguage } from "./engine";

function buildArtifact(build: BuildResult) {
  if (build.success && build.artifact) return build.artifact;
  const diagnostics = build.diagnostics.map(
    (d) => `${d.file}:${d.line}:${d.column}: ${d.message}`,
  );
  throw new JudgeError(
    "CE",
    diagnostics.join("\n") ||
      build.stderr ||
      build.stdout ||
      "Compilation failed.",
  );
}

function execution(result: RunResult, timeMs: number): ExecutionResult {
  const elapsed = result.executionDurationMs ?? result.durationMs;
  const common = { elapsed, output: result.stdout, stderr: result.stderr };
  switch (result.termination) {
    case "output-limit":
      return { ...common, status: "OLE", message: "Output limit exceeded." };
    case "wall-time-limit":
    case "logical-time-limit":
    case "instruction-limit":
      return { ...common, status: "TLE", message: "" };
    case "exited":
      if (elapsed > timeMs) return { ...common, status: "TLE", message: "" };
      if (result.code === 0) return { ...common, status: "OK", message: "" };
      return { ...common, status: "RE", message: `Exit code ${result.code}` };
    default:
      return {
        ...common,
        status: "RE",
        message: result.trapMessage || result.termination,
      };
  }
}

// The Python toolchain packages source. Check syntax once with the actual
// interpreter before judging cases, without executing any submission code.
async function checkPython(engine: Engine, source: string) {
  const entry = "check.py";
  const check = `import sys
try:
    compile(sys.stdin.buffer.read(), "main.py", "exec")
except (SyntaxError, ValueError) as error:
    print(f"{type(error).__name__}: {error}")
`;
  const artifact = buildArtifact(
    await engine.compile({
      language: "python",
      entry,
      files: { [entry]: check },
      optimization: "release",
    }),
  );
  const result = await engine.run(artifact, { stdin: source });
  if (result.termination !== "exited" || result.code !== 0)
    throw new JudgeError("IE", result.stderr || result.termination);
  if (result.stdout) throw new JudgeError("CE", result.stdout);
}

export function forgeLanguage(
  id: ForgeLanguage,
  label: string,
  entryFile: string,
): LanguageAdapter {
  return {
    id,
    label,
    entryFile,
    async prepare(files, signal, progress) {
      signal.throwIfAborted();
      if (!globalThis.crossOriginIsolated)
        throw new JudgeError(
          "IE",
          "This language requires cross-origin isolation (COOP: same-origin, COEP: require-corp) on HTTPS or localhost.",
        );
      progress({ phase: "loading" });
      const base = new URL(
        `${import.meta.env.BASE_URL}toolchain/forge/`,
        document.baseURI,
      );
      const { openEngine }: typeof import("./engine") = await import(
        /* @vite-ignore */ new URL("engine.js", base).href
      );
      signal.throwIfAborted();
      const engine = openEngine(id, new URL("toolchains/", base).href);
      const dispose = () => engine.dispose();
      signal.addEventListener("abort", dispose, { once: true });
      try {
        const unsubscribe = engine.onProgress((p) => {
          if (p.phase === "loading-toolchain")
            progress({
              phase: "loading",
              percent:
                p.progress == null ? undefined : Math.round(100 * p.progress),
            });
          else if (p.phase === "compiling" || p.phase === "linking")
            progress({ phase: "compiling" });
        });
        await engine.ready();
        if (id === "python") await checkPython(engine, files[entryFile]);
        const artifact = buildArtifact(
          await engine.compile({
            language: id,
            entry: entryFile,
            files,
            optimization: "release",
            target: "wasip1",
          }),
        );
        unsubscribe();
        return {
          async runCase(input, limits, runSignal) {
            runSignal.throwIfAborted();
            runSignal.addEventListener("abort", dispose, { once: true });
            try {
              const result = await engine.run(artifact, {
                stdin: input,
                resources: {
                  wallTimeLimitMs: limits.timeMs,
                  logicalTimeLimitMs: limits.timeMs,
                  // Casebench problems specify seconds. Leave headroom in
                  // the SDK's separate deterministic instruction budget.
                  instructionBudget: 1e14,
                  outputLimitBytes: limits.outputBytes,
                },
              });
              return execution(result, limits.timeMs);
            } finally {
              runSignal.removeEventListener("abort", dispose);
            }
          },
          dispose,
        };
      } catch (error) {
        dispose();
        signal.throwIfAborted();
        throw error;
      } finally {
        signal.removeEventListener("abort", dispose);
      }
    },
  };
}
