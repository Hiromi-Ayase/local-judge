import type { ExecutionResult, SourceFiles } from "../../judge/types";
export type CompileRequest = { files: SourceFiles; compilerURL: string };
export type CompileReply =
  | { kind: "loading"; percent: number }
  | { kind: "compiling" }
  | { kind: "compiled"; module: WebAssembly.Module }
  | { kind: "error"; verdict: "CE" | "IE"; message: string };
export type RunRequest =
  | {
      kind: "prepare";
      module: WebAssembly.Module;
      input: string;
      outputBytes: number;
    }
  | { kind: "execute" };
export type RunReply =
  | { kind: "ready" }
  | { kind: "done"; result: ExecutionResult };
