import type { WASI } from "@bjorn3/browser_wasi_shim";

export async function runRustc(
  module: WebAssembly.Module,
  wasi: WASI,
): Promise<number> {
  // The pinned rustc imports 252 initial pages and allows growth to 1 GiB.
  const memory = new WebAssembly.Memory({
    initial: 252,
    maximum: 16384,
    shared: true,
  });
  wasi.inst = { exports: { memory } };
  const workers = new Set<Worker>();
  try {
    return await new Promise<number>((resolve, reject) => {
      let nextId = 1;
      function spawn(id: number, arg: number) {
        const thread = new Worker(
          new URL("./thread.worker.ts", import.meta.url),
          { type: "module" },
        );
        workers.add(thread);
        const reply = new Int32Array(new SharedArrayBuffer(8));
        thread.onerror = (event) =>
          reject(Error(event.message || "rustc thread failed"));
        thread.onmessage = ({ data }) => {
          if (data.done) {
            thread.terminate();
            workers.delete(thread);
            if (!id) resolve(0);
            return;
          }
          try {
            const { name, args } = data;
            if (name === "proc_exit") {
              resolve(args[0]);
              return;
            }
            let result;
            if (name === "thread-spawn") {
              result = nextId++;
              spawn(result, args[0]);
            } else {
              result = wasi.wasiImport[name](...args);
            }
            Atomics.store(reply, 1, Number(result));
            Atomics.store(reply, 0, 1);
            Atomics.notify(reply, 0);
          } catch (error) {
            reject(error);
          }
        };
        thread.postMessage({ module, memory, reply, id, arg });
      }
      spawn(0, 0);
    });
  } finally {
    for (const thread of workers) thread.terminate();
  }
}
