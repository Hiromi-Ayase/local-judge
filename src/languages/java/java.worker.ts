import {
  compileJavaModule,
  defaults,
  hasStringBuiltins,
} from "../../../vendor/teavm/java-compiler-runtime.mjs";
import { jsBodyFactories } from "../../../vendor/teavm/java-compiler-bindings.mjs";
import { JudgeError } from "../../judge/types";
import { asset, serveCompiler } from "../compiler";

interface TeaVMCompiler {
  setSdk(data: Int8Array): void;
  setTeaVMClasslib(data: Int8Array): void;
  addSourceFile(path: string, text: string): void;
  onDiagnostic(
    report: (d: {
      severity: string;
      message: string;
      fileName: string;
      lineNumber: number;
    }) => void,
  ): void;
  compile(): boolean;
  findEntryClass(path: string): string | null;
  generateWebAssembly(options: {
    mainClass: string;
    outputName: string;
    optimization: string;
  }): boolean;
  getWebAssemblyOutputFile(name: string): Int8Array | null;
}

serveCompiler(async ({ files, base }, compiling) => {
  const read = (suffix: string) =>
    asset(base, "java/java-teavm-0.13.1." + suffix).then((r) =>
      r.arrayBuffer(),
    );
  const [module, sdk, classlib] = await Promise.all([
    read("compiler.wasm").then((b) => compileJavaModule(new Uint8Array(b))),
    read("compile-classlib.bin"),
    read("runtime-classlib.bin"),
  ]);
  const imports: WebAssembly.Imports = {},
    exports: Record<string, unknown> = {};
  const context = defaults(
    imports,
    exports,
    { jsBodyFactories },
    module,
    await hasStringBuiltins(),
  );
  const instance = await WebAssembly.instantiate(module, imports);
  context.supplyExports(instance.exports);
  for (const [name, value] of Object.entries(instance.exports)) {
    if (value instanceof WebAssembly.Global)
      Object.defineProperty(exports, name, { get: () => value.value });
  }
  compiling();
  const compiler = (exports.createCompiler as () => TeaVMCompiler)();
  compiler.setSdk(new Int8Array(sdk));
  compiler.setTeaVMClasslib(new Int8Array(classlib));
  const errors: string[] = [];
  compiler.onDiagnostic((d) => {
    if (d.severity === "error")
      errors.push(`${d.fileName || "Main.java"}:${d.lineNumber}: ${d.message}`);
  });
  for (const [path, source] of Object.entries(files)) {
    if (path.endsWith(".java")) compiler.addSourceFile(path, source);
  }
  if (!compiler.compile() || errors.length)
    throw new JudgeError("CE", errors.join("\n") || "Java compilation failed.");
  const mainClass = compiler.findEntryClass("Main.java");
  if (!mainClass)
    throw new JudgeError("CE", "Main.java にエントリクラスがありません。");
  if (
    !compiler.generateWebAssembly({
      mainClass,
      outputName: "app",
      optimization: "release",
    })
  ) {
    if (errors.length) throw new JudgeError("CE", errors.join("\n"));
    throw Error("TeaVM could not generate a WASI program.");
  }
  const bytes = compiler.getWebAssemblyOutputFile("app");
  if (!bytes) throw Error("TeaVM did not produce app.wasm.");
  return {
    module: await WebAssembly.compile(Uint8Array.from(bytes)),
    // Growing the default 2 MiB heap with live arrays can corrupt them on this
    // TeaVM version. Reserve space with its public runtime exports before main,
    // then collect the temporary array so submissions can use the entire heap.
    initialize: [
      { name: "teavm_allocateByteArray", args: [64 * 1024 * 1024] },
      { name: "teavm_gc_collectFull", args: [] },
    ],
  };
});
