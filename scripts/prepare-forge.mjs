import { cp, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const dest = fileURLToPath(
  new URL("../public/toolchain/forge/", import.meta.url),
);
await mkdir(dest, { recursive: true });

// Keep the prebuilt workers and their relative imports at stable URLs under
// both Vite dev and static hosting, including deployments under a subpath.
const host = dirname(fileURLToPath(import.meta.resolve("@wasm-oj/browser")));
await cp(join(host, "assets"), join(dest, "assets"), { recursive: true });
for (const name of [
  "browser",
  "toolchain-rust",
  "toolchain-java",
  "toolchain-python",
]) {
  const pkg = dirname(
    fileURLToPath(import.meta.resolve(`@wasm-oj/${name}/package.json`)),
  );
  if (name !== "browser")
    await cp(join(pkg, "assets"), join(dest, "toolchains"), {
      recursive: true,
    });
  for (const notice of ["LICENSE", "THIRD_PARTY_NOTICES.md", "licenses"])
    await cp(join(pkg, notice), join(dest, "notices", name, notice), {
      recursive: true,
    });
}
await build({
  entryPoints: [
    fileURLToPath(new URL("../src/languages/forge/engine.ts", import.meta.url)),
  ],
  outfile: join(dest, "engine.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
});
