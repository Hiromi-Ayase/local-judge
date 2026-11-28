import { parentPort, workerData } from "node:worker_threads";
import { readFile } from "node:fs/promises";
globalThis.self = globalThis;
globalThis.crossOriginIsolated = false;
globalThis.SharedArrayBuffer = undefined;
globalThis.postMessage = (message) => parentPort.postMessage(message);
globalThis.fetch = async (url) => new Response(await readFile(url));
await import(workerData);
parentPort.on("message", (data) => globalThis.onmessage({ data }));
