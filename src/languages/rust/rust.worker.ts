import {
  ConsoleStdout,
  Directory,
  File,
  OpenFile,
  PreopenDirectory,
  WASI,
} from "@bjorn3/browser_wasi_shim";
import type * as LLVM from "@yowasp/clang";
import { unzipSync } from "fflate";
import { JudgeError } from "../../judge/types";
import { asset, packedAsset, serveCompiler } from "../compiler";
import { directory, fileTree } from "../files";
import { runRustc } from "./threads";

serveCompiler(async ({ files, base }, compiling) => {
  if (
    !globalThis.crossOriginIsolated ||
    typeof SharedArrayBuffer === "undefined"
  )
    throw Error("Rust のコンパイルにはクロスオリジン分離が必要です。");
  const [compiler, sysroot, link, clang] = await Promise.all([
    packedAsset(base, "rust/rustc.wasm.bin").then((bytes) =>
      WebAssembly.compile(bytes),
    ),
    packedAsset(base, "rust/sysroot.zip.bin").then((bytes) =>
      unzipSync(new Uint8Array(bytes)),
    ),
    asset(base, "rust/link.json").then((r) => r.json() as Promise<string[]>),
    import(/* @vite-ignore */ new URL("clang.js", base).href) as Promise<
      typeof LLVM
    >,
  ]);
  const linker = clang.commands["wasm-ld"];
  await linker(undefined, {}, { fetchProgress() {} });
  const libraries = fileTree(sysroot);
  const work = directory(fileTree(files));
  const root = new PreopenDirectory(
    "/",
    new Map([
      ["rust", directory(libraries, true)],
      ["work", work],
      ["tmp", new Directory(new Map())],
    ]),
  );
  const decoder = new TextDecoder();
  let diagnostics = "";
  const capture = (bytes: Uint8Array | null) => {
    if (bytes && diagnostics.length < 32000)
      diagnostics += decoder.decode(bytes, { stream: true });
  };
  const wasi = new WASI(
    [
      "rustc",
      "--target",
      "wasm32-wasip1-threads",
      "--sysroot",
      "/rust",
      "-Zno-parallel-backend",
      "-Zthreads=1",
      "-Ccodegen-units=1",
      "-Copt-level=2",
      "--error-format=json",
      "--edition=2024",
      "-Cpanic=abort",
      "-Csave-temps=yes",
      "--emit=obj",
      "/work/main.rs",
      "-o",
      "/work/submission.o",
    ],
    [
      "RUSTC_BOOTSTRAP=1",
      "RUST_MIN_STACK=16777216",
      "HOME=/work",
      "TMPDIR=/tmp",
      "PWD=/work",
    ],
    [
      new OpenFile(new File([])),
      new ConsoleStdout(capture),
      new ConsoleStdout(capture),
      root,
    ],
    { debug: false },
  );
  compiling();
  let failure = "";
  const code = await runRustc(compiler, wasi).catch((error) => {
    failure = String(error);
    return -1;
  });
  if (code !== 0) {
    // This build of rustc can trap after emitting a source diagnostic. Only
    // structured source errors are CE; a crash without one is a judge failure.
    const errors: string[] = [];
    for (const line of diagnostics.split("\n")) {
      try {
        const item = JSON.parse(line);
        if (item.level === "error" && item.spans?.length)
          errors.push(item.rendered ?? item.message);
      } catch {
        /* rustc may also write plain text */
      }
    }
    if (errors.length) throw new JudgeError("CE", errors.join("\n"));
    throw Error(diagnostics.trim() || failure || `rustc exited with ${code}`);
  }
  const object = work.contents.get("submission.o");
  const allocator = [...work.contents].find(
    ([name]) => name.endsWith(".rcgu.bc") && !name.endsWith("-cgu.0.rcgu.bc"),
  )?.[1];
  if (!(object instanceof File) || !(allocator instanceof File))
    throw Error(
      "Missing rustc output: " + [...work.contents.keys()].join(", "),
    );
  diagnostics = "";
  const inputs = {
    rust: libraries,
    "submission.o": object.data,
    "alloc.bc": allocator.data,
  };
  let output;
  try {
    output = await linker(link, inputs, {
      stdout: capture,
      stderr: capture,
      decodeASCII: false,
      fetchProgress() {},
    });
  } catch (error) {
    if (error instanceof clang.Exit)
      throw new JudgeError("CE", diagnostics || String(error));
    throw error;
  }
  const bytes = output?.["program.wasm"];
  if (!(bytes instanceof Uint8Array))
    throw Error(diagnostics || "Rust linker produced no program.");
  return { module: await WebAssembly.compile(Uint8Array.from(bytes)) };
});
