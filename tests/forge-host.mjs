// Supply the browser's worker, static HTTP and Cache Storage transports.
// All compilation, WASI, guest execution and limits use the shipped SDK.
import { Worker as Thread, parentPort, workerData } from "node:worker_threads";
import * as modules from "node:module";
import { resolveObjectURL } from "node:buffer";
import { createReadStream } from "node:fs";
import { readFile, writeFile, rename } from "node:fs/promises";
import { Readable } from "node:stream";
import { createHash, randomUUID } from "node:crypto";
import { join } from "node:path";
import { site, assetPath, resolve, load } from "./forge-site.mjs";

export function installBrowser(cacheDirectory) {
  if (modules.registerHooks) modules.registerHooks({ resolve, load });
  else modules.register("./forge-site.mjs", import.meta.url);
  Object.assign(globalThis, {
    self: globalThis,
    crossOriginIsolated: true,
    location: new URL(site),
  });
  Object.defineProperty(navigator, "hardwareConcurrency", { value: 4 });
  globalThis.fetch = async (request) => {
    const url = new URL(
      request instanceof Request ? request.url : request,
      site,
    );
    const stream = createReadStream(assetPath(url.href));
    return new Response(Readable.toWeb(stream), {
      headers: {
        "Content-Type": url.pathname.endsWith(".wasm")
          ? "application/wasm"
          : "application/octet-stream",
      },
    });
  };
  globalThis.caches = {
    async open(name) {
      function key(request) {
        const url = request instanceof Request ? request.url : String(request);
        return join(
          cacheDirectory,
          createHash("sha256")
            .update(name + "\0" + url)
            .digest("hex"),
        );
      }
      return {
        async match(request) {
          try {
            return new Response(await readFile(key(request)));
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
          }
        },
        async put(request, response) {
          const path = key(request),
            tmp = path + randomUUID();
          await writeFile(tmp, new Uint8Array(await response.arrayBuffer()));
          await rename(tmp, path);
        },
      };
    },
  };
  globalThis.Worker = class extends EventTarget {
    constructor(url, { name } = {}) {
      super();
      this.thread = new Thread(new URL(import.meta.url), {
        workerData: { cacheDirectory },
        name,
      });
      this.thread.on("message", (data) => {
        const event = new MessageEvent("message", { data });
        this.dispatchEvent(event);
        if (!event.cancelBubble) this.onmessage?.(event);
      });
      this.thread.on("error", (error) => {
        const event = Object.assign(new Event("error"), {
          error,
          message: error.message,
        });
        this.dispatchEvent(event);
        this.onerror?.(event);
      });
      const blob = resolveObjectURL(String(url));
      this.ready = Promise.resolve(
        blob ? blob.text() : `await import(${JSON.stringify(String(url))})`,
      ).then((script) => this.thread.postMessage({ script }));
    }
    postMessage(data, transfer) {
      this.ready.then(() => this.thread.postMessage({ data }, transfer));
    }
    terminate() {
      this.thread.terminate();
    }
  };
}

if (parentPort && workerData?.cacheDirectory) {
  installBrowser(workerData.cacheDirectory);
  const target = new EventTarget();
  for (const method of [
    "addEventListener",
    "removeEventListener",
    "dispatchEvent",
  ])
    globalThis[method] = target[method].bind(target);
  let onmessage;
  Object.defineProperty(globalThis, "onmessage", {
    get: () => onmessage,
    set(handler) {
      if (onmessage) target.removeEventListener("message", onmessage);
      onmessage = handler;
      if (handler) target.addEventListener("message", handler);
    },
  });
  globalThis.postMessage = (data, transfer) =>
    parentPort.postMessage(data, transfer);
  globalThis.close = () => parentPort.close();
  let bootstrap;
  parentPort.on("message", async (message) => {
    if ("script" in message) {
      bootstrap = import(
        "data:text/javascript;base64," +
          Buffer.from(message.script).toString("base64")
      );
    } else {
      await bootstrap;
      target.dispatchEvent(new MessageEvent("message", { data: message.data }));
    }
  });
}
