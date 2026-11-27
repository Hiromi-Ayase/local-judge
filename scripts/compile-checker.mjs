// Build the pinned Library Checker special judge with the project's WASI compiler.
import { readFile, writeFile } from "node:fs/promises";
import { commands } from "@yowasp/clang";

const [source, header, output] = process.argv.slice(2);
// YoWASP does not ship the C++ exception runtime. This testlib branch only
// handles an unknown internal verdict. Treat it as a checker error in WASI.
const testlib = await readFile(header, "utf8");
const unsupported = 'throw "Unexpected verdict";';
if (!testlib.includes(unsupported))
  throw Error("Review the testlib WASI adaptation");
const files = {
  "checker.cpp": await readFile(source, "utf8"),
  "testlib.h": testlib.replace(unsupported, "std::abort();"),
};
try {
  const built = await commands["clang++"](
    [
      "-std=c++17",
      "-O1",
      "-fno-exceptions",
      "-o",
      "checker.wasm",
      "checker.cpp",
    ],
    files,
    { stdin: null, fetchProgress() {} },
  );
  await writeFile(output, built["checker.wasm"]);
} catch (error) {
  throw Error(`Could not compile ${source}: ${error.message}`);
}
