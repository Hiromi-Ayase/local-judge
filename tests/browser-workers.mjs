// Run the Vite-built modules in real worker_threads, with local files as the
// static site. Propagate the isolation setting to every nested compiler worker.
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { Worker as Thread, parentPort, workerData } from "node:worker_threads";

export const site = new URL("../dist/", import.meta.url);
const assets = new URL("assets/", site);
const built = readdirSync(assets);

export function installWorkers(isolated) {
  Object.assign(globalThis, {
    self: globalThis,
    crossOriginIsolated: isolated,
  });
  if (parentPort && !isolated) globalThis.SharedArrayBuffer = undefined;
  globalThis.fetch = async (url) => {
    const bytes = await readFile(new URL(url, site));
    return new Response(bytes);
  };
  const threads = new Set();
  globalThis.Worker = class {
    constructor(url) {
      const name = new URL(url).pathname.split("/").pop();
      const script = name.endsWith(".ts")
        ? built.find((file) => file.startsWith(name.replace(".ts", "-")))
        : name;
      if (!script) throw Error("Missing built worker: " + name);
      this.thread = new Thread(new URL(import.meta.url), {
        workerData: { script, isolated },
      });
      threads.add(this.thread);
      this.thread.once("exit", () => threads.delete(this.thread));
      this.thread.on("message", (data) => this.onmessage?.({ data }));
      this.thread.on("error", (error) => this.onerror?.(error));
    }
    postMessage(data) {
      this.thread.postMessage(data);
    }
    terminate() {
      return this.thread.terminate();
    }
  };
  return () => Promise.all([...threads].map((thread) => thread.terminate()));
}

if (parentPort) {
  installWorkers(workerData.isolated);
  globalThis.postMessage = (message) => parentPort.postMessage(message);
  await import(new URL(workerData.script, assets));
  parentPort.on("message", (data) => globalThis.onmessage({ data }));
}
