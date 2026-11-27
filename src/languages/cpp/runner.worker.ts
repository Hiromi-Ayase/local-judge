import { WASI, File, OpenFile, ConsoleStdout } from "@bjorn3/browser_wasi_shim";
import type { RunReply, RunRequest } from "./protocol";
import type { ExecutionResult, RuntimeStatus } from "../../judge/types";
const send = (reply: RunReply) => self.postMessage(reply);
class OutputLimit extends Error {}
function prepare(
  data: Extract<RunRequest, { kind: "prepare" }>,
): () => ExecutionResult {
  let total = 0;
  function stream() {
    let buffer = new Uint8Array(1024),
      size = 0;
    return {
      fd: new ConsoleStdout((bytes) => {
        total += bytes.length;
        if (total > data.outputBytes) throw new OutputLimit();
        const needed = size + bytes.length;
        if (needed > buffer.length) {
          const next = new Uint8Array(
            Math.min(data.outputBytes, Math.max(needed, buffer.length * 2)),
          );
          next.set(buffer.subarray(0, size));
          buffer = next;
        }
        buffer.set(bytes, size);
        size = needed;
      }),
      read: () => new TextDecoder().decode(buffer.subarray(0, size)),
    };
  }
  const stdout = stream(),
    stderr = stream();
  const stdin = new OpenFile(
    new File(new TextEncoder().encode(data.input), { readonly: true }),
  );
  const wasi = new WASI(["main"], [], [stdin, stdout.fd, stderr.fd]);
  const instance = new WebAssembly.Instance(data.module, {
    wasi_snapshot_preview1: wasi.wasiImport,
  });
  return () => {
    let status: RuntimeStatus = "OK",
      message = "";
    const start = performance.now();
    try {
      const code = wasi.start(
        instance as WebAssembly.Instance & {
          exports: { memory: WebAssembly.Memory; _start: () => void };
        },
      );
      if (code !== 0) {
        status = "RE";
        message = `Exit code ${code}`;
      }
    } catch (error) {
      status = error instanceof OutputLimit ? "OLE" : "RE";
      message =
        error instanceof OutputLimit
          ? `Output exceeds ${data.outputBytes} bytes.`
          : String(error);
    }
    return {
      status,
      message,
      elapsed: performance.now() - start,
      output: stdout.read(),
      stderr: stderr.read(),
    };
  };
}
let execute: (() => ExecutionResult) | undefined;
self.onmessage = ({ data }: MessageEvent<RunRequest>) => {
  if (data.kind === "prepare") {
    try {
      execute = prepare(data);
      send({ kind: "ready" });
    } catch (error) {
      send({
        kind: "done",
        result: {
          status: "RE",
          elapsed: 0,
          output: "",
          stderr: "",
          message: String(error),
        },
      });
    }
  } else if (execute) {
    send({ kind: "done", result: execute() });
  }
};
