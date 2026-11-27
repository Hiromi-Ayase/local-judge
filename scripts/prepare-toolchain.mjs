import { mkdir, readFile, rm, writeFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

// Gzip is part of our file format. Vite treats a .gz suffix as HTTP content
// encoding, which would make Fetch decode the data before the worker sees it.
const packedSuffix = ".bin";
const upstream = dirname(fileURLToPath(import.meta.resolve("@yowasp/clang")));
const output = fileURLToPath(new URL("../public/toolchain/", import.meta.url));
await mkdir(output, { recursive: true });
// Remove the generated emulator assets left by older checkouts before Vite copies public/.
await rm(join(output, "v86"), { recursive: true, force: true });
for (const name of [
  "llvm.core.wasm",
  "llvm.core2.wasm",
  "llvm.core3.wasm",
  "llvm.core4.wasm",
  "llvm-resources.tar",
]) {
  const source = join(upstream, name),
    target = join(output, name + packedSuffix);
  const cached = await stat(target).catch(() => null);
  if (!cached || cached.mtimeMs < (await stat(source)).mtimeMs) {
    await writeFile(target, gzipSync(await readFile(source), { level: 6 }));
  }
  // Don't copy the previous generated asset into dist alongside the new one.
  await rm(join(output, name + ".gz"), { force: true });
}
const original = await readFile(join(upstream, "bundle.js"), "utf8");
const marker = "var fetch_default = fetch2;";
if (!original.includes(marker))
  throw Error("Update the resource loader for this version of YoWASP.");
await writeFile(
  join(output, "clang.js"),
  original.replace(
    marker,
    `async function fetch_default(url) {
  const response = await fetch(new URL(url.href + ${JSON.stringify(packedSuffix)}));
  if (!response.ok) throw new Error('Cannot load ' + url.pathname + ' (' + response.status + ')');
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip')), {
    headers: {'Content-Type': url.pathname.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream'}
  });
}`,
  ),
);
