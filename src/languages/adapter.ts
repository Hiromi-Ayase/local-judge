import {
  JudgeError,
  type ExecutionResult,
  type RunLimits,
  type LanguageAdapter,
  type Progress,
  type SourceFiles,
} from "../judge/types";
import type {
  Program,
  CompileReply,
  CompileRequest,
  RunReply,
  RunRequest,
} from "./protocol";

async function compile(
  worker: Worker,
  files: SourceFiles,
  signal: AbortSignal,
  progress: (p: Progress) => void,
  release: () => void,
): Promise<Program> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    function cleanup() {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    }
    function fail(error: unknown) {
      cleanup();
      worker.onerror = worker.onmessage = worker.onmessageerror = null;
      worker.terminate();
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
    worker.onmessageerror = () =>
      fail(new JudgeError("IE", "Cannot receive compiler output."));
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
          release();
          resolve(data.program);
          break;
        case "error": {
          const error = new JudgeError(data.verdict, data.message);
          if (data.verdict === "IE") fail(error);
          else {
            cleanup();
            release();
            reject(error);
          }
          break;
        }
      }
    };
    const base = new URL(
      `${import.meta.env.BASE_URL}toolchain/`,
      document.baseURI,
    ).href;
    try {
      worker.postMessage({ files, base } satisfies CompileRequest);
    } catch (error) {
      fail(error);
    }
  });
}
function run(
  program: Program,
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
    worker.onmessageerror = () => {
      cleanup();
      reject(new JudgeError("IE", "Cannot receive case output."));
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
    try {
      worker.postMessage({
        kind: "prepare",
        program,
        input,
        outputBytes: limits.outputBytes,
      } satisfies RunRequest);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}
export function wasiLanguage(
  description: Omit<LanguageAdapter, "prepare">,
  compiler: () => Worker,
  keepWarm = false,
): LanguageAdapter {
  let idle: Worker | undefined;
  return {
    ...description,
    async prepare(files, signal, progress) {
      signal.throwIfAborted();
      const worker = idle ?? compiler();
      idle = undefined;
      const program = await compile(worker, files, signal, progress, () => {
        worker.onerror = worker.onmessage = worker.onmessageerror = null;
        if (keepWarm && !idle) idle = worker;
        else worker.terminate();
      });
      return {
        runCase: (input, limits, signal) => run(program, input, limits, signal),
      };
    },
  };
}
