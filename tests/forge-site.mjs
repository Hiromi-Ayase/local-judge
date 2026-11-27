// Serve Vite's built static assets to Node's module loader and Fetch under
// an HTTP origin. Keep the original import.meta.url used by nested workers.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const site = "https://casebench.test/practice/";
const directory = new URL("../dist/", import.meta.url);
export function assetPath(url) {
  if (!url.startsWith(site)) throw Error(`Unexpected test URL: ${url}`);
  return fileURLToPath(
    new URL(new URL(url).pathname.slice("/practice/".length), directory),
  );
}
export function resolve(specifier, context, next) {
  if (specifier.startsWith(site)) return { url: specifier, shortCircuit: true };
  return next(specifier, context);
}
export function load(url, context, next) {
  if (!url.startsWith(site)) return next(url, context);
  return {
    format: "module",
    source: readFileSync(assetPath(url), "utf8"),
    shortCircuit: true,
  };
}
