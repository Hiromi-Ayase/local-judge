import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { compressPagesCases } from "./scripts/compress-pages-cases.mjs";
import { defineConfig, type Plugin } from "vite";

function pagesIsolation(): Plugin {
  const script = "coi-serviceworker.js";
  const vendor = new URL("./vendor/coi-serviceworker/", import.meta.url);
  const source = readFileSync(new URL(script, vendor));
  const version = createHash("sha256").update(source).digest("hex").slice(0, 12);
  return {
    name: "pages-cross-origin-isolation",
    apply: "build",
    async writeBundle({ dir }) {
      if (dir) await compressPagesCases(dir);
    },
    transformIndexHtml() {
      return [
        {
          tag: "script",
          attrs: { src: `./${script}?v=${version}` },
          injectTo: "head-prepend",
        },
      ];
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: script,
        source,
      });
      this.emitFile({
        type: "asset",
        fileName: "licenses/coi-serviceworker.txt",
        source: readFileSync(new URL("LICENSE", vendor)),
      });
    },
  };
}

export default defineConfig(async ({ isPreview }) => {
  // Generate public assets before Vite indexes publicDir, including for a
  // direct `vite dev` invocation. Preview serves the already-built dist.
  if (!isPreview) {
    if (!existsSync(new URL("./public/problems/catalog.json", import.meta.url)))
      throw Error("問題データを生成してください: pnpm problems:sync");
    await Promise.all([
      import("./scripts/prepare-toolchain.mjs"),
      import("./scripts/prepare-runtimes.mjs"),
    ]);
  }
  const headers = {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
  return {
    plugins: [
      {
        name: "local-judge-license",
        apply: "build",
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "licenses/local-judge.txt",
            source: readFileSync(new URL("./LICENSE", import.meta.url)),
          });
        },
      },
      process.env.LOCAL_JUDGE_PAGES === "true" && pagesIsolation(),
    ],
    base: "./",
    server: { headers },
    preview: { headers },
    worker: { format: "es" },
    build: { target: "es2022", license: { fileName: "licenses/frontend.md" } },
  };
});
