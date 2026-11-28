import {
  WASI,
  File,
  PreopenDirectory,
  OpenFile,
  ConsoleStdout,
} from "@bjorn3/browser_wasi_shim";
import { directory, fileTree } from "./files";
import type { Program } from "./protocol";
import type { ExecutionResult, RuntimeStatus } from "../judge/types";
class OutputLimit extends Error {}
export async function prepareProcess(
  program: Program,
  input: string,
  outputBytes: number,
): Promise<() => ExecutionResult> {
  let total = 0;
  function stream() {
    let buffer = new Uint8Array(1024),
      size = 0;
    return {
      fd: new ConsoleStdout((bytes) => {
        total += bytes.length;
        if (total > outputBytes) throw new OutputLimit();
        const needed = size + bytes.length;
        if (needed > buffer.length) {
          const next = new Uint8Array(
            Math.min(outputBytes, Math.max(needed, buffer.length * 2)),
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
    new File(new TextEncoder().encode(input), { readonly: true }),
  );
  const fds = [stdin, stdout.fd, stderr.fd];
  const wasi = new WASI(program.args ?? ["main"], program.env ?? [], fds, {
    debug: false,
  });
  if (program.files) {
    const files: Record<string, string | Uint8Array> = Object.create(null);
    for (const [path, content] of Object.entries(program.files)) {
      files[path] =
        typeof content === "string"
          ? content
          : new Uint8Array(await content.arrayBuffer());
    }
    const root = directory(fileTree(files));
    wasi.fds.push(new PreopenDirectory("/", root.contents));
  }
  return () => {
    let status: RuntimeStatus = "OK",
      message = "";
    const start = performance.now();
    try {
      // Instantiation can run a Wasm start function supplied by the compiler.
      // Charge it to this case under the same deadline as _start.
      const instance = new WebAssembly.Instance(program.module, {
        wasi_snapshot_preview1: wasi.wasiImport,
        wasi: { "thread-spawn": () => -1 },
      }) as WebAssembly.Instance & {
        exports: { memory: WebAssembly.Memory; _start: () => void };
      };
      wasi.inst = instance;
      for (const { name, args } of program.initialize ?? []) {
        const initialize = instance.exports[name];
        if (typeof initialize !== "function")
          throw Error("Missing WASI initializer: " + name);
        initialize(...args);
      }
      const code = wasi.start(instance);
      if (code !== 0) {
        status = "RE";
        message = `Exit code ${code}`;
      }
    } catch (error) {
      status = error instanceof OutputLimit ? "OLE" : "RE";
      message =
        error instanceof OutputLimit
          ? `Output exceeds ${outputBytes} bytes.`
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
