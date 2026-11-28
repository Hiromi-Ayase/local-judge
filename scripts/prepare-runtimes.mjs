import { createHash } from "node:crypto";
import {
  cp,
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { zipSync } from "fflate";

const zipOptions = { level: 0, mtime: new Date(1980, 0, 1) };
const output = fileURLToPath(new URL("../public/toolchain/", import.meta.url));
// Each immutable WebC v3 archives the compiler atoms and standard library volumes.
// Extract entries in memory. Only explicitly named build outputs go to public/.
function unpackWebC(data) {
  if (!data.subarray(0, 8).equals(Buffer.from("\0webc003")))
    throw Error("Expected WebC v3");
  const u64 = (offset) => Number(data.readBigUInt64LE(offset));
  const volumes = {};
  for (let cursor = 8; cursor < data.length; ) {
    const tag = data[cursor++];
    if (tag !== 2) cursor += 32;
    const size = u64(cursor);
    cursor += 8;
    const end = cursor + size;
    if (tag === 3 || tag === 4) {
      let name = "atoms";
      if (tag === 4) {
        const length = u64(cursor);
        name = data.toString("utf8", cursor + 8, cursor + 8 + length);
        cursor += 8 + length;
      }
      const header = cursor + 8,
        body = header + u64(cursor) + 8;
      const entries = (volumes[name] = {});
      function visit(offset, path) {
        const node = header + offset;
        if (data[node] === 31) {
          entries[path] = data.subarray(
            body + u64(node + 1),
            body + u64(node + 9),
          );
          return;
        }
        if (data[node] !== 30) throw Error("Unsupported WebC directory entry");
        const stop = node + 9 + u64(node + 1);
        for (let pos = node + 65; pos < stop; ) {
          const child = u64(pos),
            length = u64(pos + 40);
          pos += 48;
          visit(
            child,
            path + (path ? "/" : "") + data.toString("utf8", pos, pos + length),
          );
          pos += length;
        }
      }
      visit(0, "");
    }
    cursor = end;
  }
  return volumes;
}

for (const language of ["java", "python", "rust"]) {
  const pkg = dirname(
    fileURLToPath(
      import.meta.resolve(`@wasm-oj/toolchain-${language}/package.json`),
    ),
  );
  const assets = join(pkg, "assets"),
    dest = join(output, language);
  await mkdir(dest, { recursive: true });
  for (const name of ["LICENSE", "THIRD_PARTY_NOTICES.md", "licenses"])
    await cp(join(pkg, name), join(output, "notices", language, name), {
      recursive: true,
    });
  if (language === "java") {
    await cp(
      fileURLToPath(new URL("../vendor/teavm/NOTICE.txt", import.meta.url)),
      join(output, "notices", language, "bindings.txt"),
    );
    await cp(assets, dest, { recursive: true });
    continue;
  }
  const manifestName = (await readdir(assets)).find((name) =>
    name.endsWith(".manifest.json"),
  );
  const manifest = JSON.parse(await readFile(join(assets, manifestName)));
  const source = join(assets, manifest.output.path);
  const outputs =
    language === "python"
      ? ["python.wasm.bin", "python314.zip.bin"]
      : ["rustc.wasm.bin", "sysroot.zip.bin", "link.json"];
  const modified = Math.max(
    (await stat(source)).mtimeMs,
    (await stat(fileURLToPath(import.meta.url))).mtimeMs,
  );
  if (
    (
      await Promise.all(
        outputs.map((name) => stat(join(dest, name)).catch(() => null)),
      )
    ).every((s) => s && s.mtimeMs >= modified)
  )
    continue;
  const bytes = await readFile(source);
  if (
    createHash("sha256").update(bytes).digest("hex") !==
    manifest.output.compressedSha256
  )
    throw Error("Corrupt " + source);
  const { atoms, python, rust } = unpackWebC(gunzipSync(bytes));
  if (language === "python") {
    const prefix = "lib/python3.14/";
    const lib = Object.fromEntries(
      Object.entries(python)
        .filter(([path]) => path.startsWith(prefix))
        .map(([path, content]) => [path.slice(prefix.length), content]),
    );
    await writeFile(join(dest, outputs[0]), gzipSync(atoms.python));
    // zipimport can load stored modules before the interpreter has imported zlib.
    await writeFile(join(dest, outputs[1]), gzipSync(zipSync(lib, zipOptions)));
  } else {
    await writeFile(join(dest, outputs[0]), gzipSync(atoms.rustc));
    await writeFile(
      join(dest, outputs[1]),
      gzipSync(zipSync(rust, zipOptions)),
    );
    await writeFile(
      join(dest, outputs[2]),
      JSON.stringify(
        manifest.linker.arguments.release
          .filter((arg) => arg !== "--import-memory")
          .map((arg) => {
            const {
              objectPlaceholder,
              allocatorPlaceholder,
              outputPlaceholder,
            } = manifest.linker.arguments;
            if (arg === objectPlaceholder) return "submission.o";
            if (arg === allocatorPlaceholder) return "alloc.bc";
            if (arg === outputPlaceholder) return "program.wasm";
            return arg.startsWith("/rust/") ? arg.slice(1) : arg;
          }),
      ),
    );
  }
}
await rm(join(output, "forge"), { recursive: true, force: true });
