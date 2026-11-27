// Keep the editable .in/.out files as plain text. Compress large files individually in dist.
import { readFile, stat, unlink, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

export async function compressPagesCases(directory) {
  const problems = join(directory, "problems");
  const catalog = JSON.parse(
    await readFile(join(problems, "catalog.json"), "utf8"),
  );
  const compressed = new Map();
  for (const category of catalog.categories) {
    for (const { id } of category.problems) {
      const metadata = join(problems, "data", id, "problem.json");
      const problem = JSON.parse(await readFile(metadata, "utf8"));
      for (const item of problem.cases) {
        for (const key of ["inputPath", "outputPath"]) {
          const path = join(directory, item[key]);
          if ((await stat(path)).size < 64 * 1024) continue;
          const data = await readFile(path);
          const digest = createHash("sha256").update(data).digest("hex");
          let shared = compressed.get(digest);
          if (shared === undefined) {
            shared = item[key] + ".gz";
            await writeFile(path + ".gz", gzipSync(data, { level: 6 }));
            compressed.set(digest, shared);
          }
          item[key] = shared;
          await unlink(path);
        }
      }
      await writeFile(metadata, JSON.stringify(problem, null, 2) + "\n");
    }
  }
}
