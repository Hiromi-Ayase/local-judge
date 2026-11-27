import { BrowserCompiler, BrowserRunner, Engine } from "@wasm-oj/browser";
import { browserSource as java } from "@wasm-oj/toolchain-java";
import { browserSource as python } from "@wasm-oj/toolchain-python";
import { browserSource as rust } from "@wasm-oj/toolchain-rust";

const sources = { java, python, rust };
export type ForgeLanguage = keyof typeof sources;

export function openEngine(language: ForgeLanguage, assetBase: string) {
  const options = { toolchains: [sources[language](assetBase)] };
  const compiler = new BrowserCompiler(options);
  try {
    return new Engine({ compiler, runner: new BrowserRunner(options) });
  } catch (error) {
    compiler.dispose();
    throw error;
  }
}
