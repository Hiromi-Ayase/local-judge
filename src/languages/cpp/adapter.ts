import {
  JudgeError,
  type ExecutionResult,
  type RunLimits,
  type LanguageAdapter,
  type Progress,
  type SourceFiles,
} from "../../judge/types";
import type {
  CompileReply,
  CompileRequest,
  RunReply,
  RunRequest,
} from "./protocol";

let compiler: Worker | undefined;
async function compile(
  files: SourceFiles,
  signal: AbortSignal,
  progress: (p: Progress) => void,
): Promise<WebAssembly.Module> {
  signal.throwIfAborted();
  compiler ??= new Worker(new URL("./compiler.worker.ts", import.meta.url), {
    type: "module",
  });
  const worker = compiler;
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    function cleanup() {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      worker.onerror = worker.onmessage = null;
    }
    function fail(error: unknown) {
      cleanup();
      worker.terminate();
      compiler = undefined;
      reject(error);
    }
    const abort = () => fail(signal.reason);
    function deadline(ms: number, phase: string) {
      clearTimeout(timer);
      timer = setTimeout(
        () => fail(new JudgeError("IE", `${phase} timed out.`)),
        ms,
      );
    }
    signal.addEventListener("abort", abort, { once: true });
    deadline(180000, "Toolchain loading");
    progress({ phase: "loading" });
    worker.onerror = (event) =>
      fail(
        new JudgeError(
          "IE",
          event.message || "Compiler worker failed to start.",
        ),
      );
    worker.onmessage = ({ data }: MessageEvent<CompileReply>) => {
      switch (data.kind) {
        case "loading":
          progress({ phase: "loading", percent: data.percent });
          break;
        case "compiling":
          deadline(90000, "Compilation");
          progress({ phase: "compiling" });
          break;
        case "compiled":
          cleanup();
          resolve(data.module);
          break;
        case "error": {
          const error = new JudgeError(data.verdict, data.message);
          if (data.verdict === "IE") fail(error);
          else {
            cleanup();
            reject(error);
          }
          break;
        }
      }
    };
    const compilerURL = new URL(
      `${import.meta.env.BASE_URL}toolchain/clang.js`,
      document.baseURI,
    ).href;
    worker.postMessage({ files, compilerURL } satisfies CompileRequest);
  });
}
function run(
  module: WebAssembly.Module,
  input: string,
  limits: RunLimits,
  signal: AbortSignal,
): Promise<ExecutionResult> {
  signal.throwIfAborted();
  const worker = new Worker(new URL("./runner.worker.ts", import.meta.url), {
    type: "module",
  });
  return new Promise((resolve, reject) => {
    const abort = () => {
      cleanup();
      reject(signal.reason);
    };
    let timer = setTimeout(() => {
      cleanup();
      reject(new JudgeError("IE", "Runner did not start."));
    }, 30000);
    function cleanup() {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      worker.terminate();
    }
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = (event) => {
      cleanup();
      reject(new JudgeError("IE", event.message || "Runner failed to start."));
    };
    worker.onmessage = ({ data }: MessageEvent<RunReply>) => {
      if (data.kind === "ready") {
        clearTimeout(timer);
        timer = setTimeout(() => {
          cleanup();
          resolve({
            status: "TLE",
            elapsed: limits.timeMs,
            output: "",
            stderr: "",
            message: "",
          });
        }, limits.timeMs);
        worker.postMessage({ kind: "execute" } satisfies RunRequest);
      } else {
        cleanup();
        resolve(
          data.result.elapsed > limits.timeMs
            ? { ...data.result, status: "TLE" }
            : data.result,
        );
      }
    };
    worker.postMessage({
      kind: "prepare",
      module,
      input,
      outputBytes: limits.outputBytes,
    } satisfies RunRequest);
  });
}
export const cpp: LanguageAdapter = {
  id: "cpp17",
  label: "C++17 · Clang",
  entryFile: "main.cpp",
  headerExtensions: [".h", ".hh", ".hpp", ".hxx"],
  async prepare(files, signal, progress) {
    const module = await compile(files, signal, progress);
    return {
      runCase: (input, limit, signal) => run(module, input, limit, signal),
    };
  },
};
