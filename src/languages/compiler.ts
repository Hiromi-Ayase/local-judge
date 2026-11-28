import { JudgeError } from "../judge/types";
import type { CompileReply, CompileRequest, Program } from "./protocol";

export function serveCompiler(
  compile: (
    request: CompileRequest,
    compiling: () => void,
    loading: (percent: number) => void,
  ) => Promise<Program>,
) {
  const send = (reply: CompileReply) => self.postMessage(reply);
  self.onmessage = async ({ data }: MessageEvent<CompileRequest>) => {
    try {
      const program = await compile(
        data,
        () => send({ kind: "compiling" }),
        (percent) => send({ kind: "loading", percent }),
      );
      send({ kind: "compiled", program });
    } catch (error) {
      send({
        kind: "error",
        verdict: error instanceof JudgeError ? error.verdict : "IE",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };
}

export async function asset(base: string, path: string) {
  const response = await fetch(new URL(path, base));
  if (!response.ok)
    throw Error(`Cannot load ${path} (HTTP ${response.status})`);
  return response;
}

export async function packedAsset(base: string, path: string) {
  const response = await asset(base, path);
  if (!response.body) throw Error("Empty toolchain asset: " + path);
  return new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}
