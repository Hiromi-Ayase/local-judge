import { JudgeError } from "../../judge/types";
import { packedAsset, serveCompiler } from "../compiler";
import type { Program } from "../protocol";
import { prepareProcess } from "../wasi";

serveCompiler(async ({ files, base }, compiling) => {
  const [module, stdlib] = await Promise.all([
    packedAsset(base, "python/python.wasm.bin").then((bytes) =>
      WebAssembly.compile(bytes),
    ),
    packedAsset(base, "python/python314.zip.bin"),
  ]);
  const program: Program = {
    module,
    args: ["python", "-B", "/main.py"],
    env: [
      "PYTHONHOME=/cpython",
      "PYTHONPATH=/cpython/lib/python314.zip",
      "PYTHONHASHSEED=0",
    ],
    files: { ...files, "cpython/lib/python314.zip": new Blob([stdlib]) },
  };
  compiling();
  const check =
    'import sys\ntry: compile(sys.stdin.buffer.read(), "main.py", "exec")\nexcept (SyntaxError, ValueError) as e: print(f"{type(e).__name__}: {e}")';
  const runCheck = await prepareProcess(
    { ...program, args: ["python", "-B", "-c", check] },
    files["main.py"],
    65536,
  );
  const result = runCheck();
  if (result.status !== "OK") throw Error(result.stderr || result.message);
  if (result.output) throw new JudgeError("CE", result.output.trim());
  return program;
});
