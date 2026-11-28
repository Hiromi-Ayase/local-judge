import type { ExecutionResult, SourceFiles } from "../judge/types";
export type CompileRequest = { files: SourceFiles; base: string };
export type CompileReply =
  | { kind: "loading"; percent: number }
  | { kind: "compiling" }
  | { kind: "compiled"; program: Program }
  | { kind: "error"; verdict: "CE" | "IE"; message: string };
export type RunRequest =
  | {
      kind: "prepare";
      program: Program;
      input: string;
      outputBytes: number;
    }
  | { kind: "execute" };
export type RunReply =
  | { kind: "ready" }
  | { kind: "done"; result: ExecutionResult };
// Everything needed to start a fresh WASI process for a case.
export interface Program {
  module: WebAssembly.Module;
  initialize?: { name: string; args: number[] }[];
  args?: string[];
  env?: string[];
  files?: Record<string, Blob | string>;
}
