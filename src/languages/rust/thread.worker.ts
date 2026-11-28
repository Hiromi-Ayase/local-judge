// rustc uses WASI threads even with one codegen unit. Each thread has its own
// Wasm stack. The compiler worker owns the one file descriptor table.
interface Start {
  module: WebAssembly.Module;
  memory: WebAssembly.Memory;
  reply: Int32Array<SharedArrayBuffer>;
  id: number;
  arg: number;
}
self.onmessage = ({
  data: { module, memory, reply, id, arg },
}: MessageEvent<Start>) => {
  function call(name: string, ...args: (number | bigint)[]) {
    Atomics.store(reply, 0, 0);
    self.postMessage({ name, args });
    Atomics.wait(reply, 0, 0);
    return Atomics.load(reply, 1);
  }
  const wasi = Object.fromEntries(
    WebAssembly.Module.imports(module)
      .filter((entry) => entry.module === "wasi_snapshot_preview1")
      .map(({ name }) => [name, (...args: number[]) => call(name, ...args)]),
  );
  const instance = new WebAssembly.Instance(module, {
    env: { memory },
    wasi_snapshot_preview1: wasi,
    wasi: { "thread-spawn": (start: number) => call("thread-spawn", start) },
  });
  const entry = instance.exports[
    id ? "wasi_thread_start" : "_start"
  ] as CallableFunction;
  entry(...(id ? [id, arg] : []));
  self.postMessage({ done: true });
};
