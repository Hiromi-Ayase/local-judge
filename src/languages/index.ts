import type { LanguageAdapter } from "../judge/types";
import { wasiLanguage } from "./adapter";

export const languages: readonly LanguageAdapter[] = [
  wasiLanguage(
    {
      id: "cpp17",
      label: "C++17 · Clang",
      entryFile: "main.cpp",
      headerExtensions: [".h", ".hh", ".hpp", ".hxx"],
    },
    () =>
      new Worker(new URL("./cpp/compiler.worker.ts", import.meta.url), {
        type: "module",
      }),
    true, // Keep Clang and its headers warm between submissions.
  ),
  wasiLanguage(
    { id: "rust", label: "Rust 2024 · rustc", entryFile: "main.rs" },
    () =>
      new Worker(new URL("./rust/rust.worker.ts", import.meta.url), {
        type: "module",
      }),
  ),
  wasiLanguage(
    { id: "java", label: "Java · TeaVM", entryFile: "Main.java" },
    () =>
      new Worker(new URL("./java/java.worker.ts", import.meta.url), {
        type: "module",
      }),
  ),
  wasiLanguage(
    { id: "python", label: "Python 3.14 · CPython", entryFile: "main.py" },
    () =>
      new Worker(new URL("./python/python.worker.ts", import.meta.url), {
        type: "module",
      }),
  ),
];
