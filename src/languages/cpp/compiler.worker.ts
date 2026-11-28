import { serveCompiler } from "../compiler";
import { JudgeError } from "../../judge/types";
import type * as Toolchain from "@yowasp/clang";
import { atcoder } from "./acl";
import stdcxx from "./include/bits/stdc++.h?raw";
serveCompiler(async ({ files, base }, compiling, loading) => {
  let diagnostics = "",
    lastProgress = -1;
  const decoder = new TextDecoder();
  function capture(bytes: Uint8Array | null) {
    if (diagnostics.length < 32000)
      diagnostics += bytes
        ? decoder.decode(bytes, { stream: true })
        : decoder.decode();
  }
  let clang: typeof Toolchain | undefined;
  try {
    clang = (await import(
      /* @vite-ignore */ new URL("clang.js", base).href
    )) as typeof Toolchain;
    const command = clang.commands["clang++"];
    await command(
      undefined,
      {},
      {
        fetchProgress: ({ doneLength, totalLength }) => {
          const percent = Math.floor((100 * doneLength) / totalLength);
          if (percent !== lastProgress) loading(percent);
          lastProgress = percent;
        },
      },
    );
    compiling();
    const artifacts = await command(
      [
        "-std=c++17",
        "-Iac-library",
        "-Iinclude",
        "-O2",
        "-fno-exceptions",
        "-Wl,--max-memory=134217728",
        "-Wl,-z,stack-size=4194304",
        "main.cpp",
        "-o",
        "program.wasm",
      ],
      {
        ...files,
        "ac-library": { atcoder },
        include: { bits: { "stdc++.h": stdcxx } },
      },
      { stdout: capture, stderr: capture, decodeASCII: false },
    );
    const executable = artifacts?.["program.wasm"];
    if (!(executable instanceof Uint8Array))
      throw Error("No WebAssembly executable was produced.");
    return { module: await WebAssembly.compile(new Uint8Array(executable)) };
  } catch (error) {
    if (clang && error instanceof clang.Exit)
      throw new JudgeError("CE", diagnostics.trim() || String(error));
    throw error;
  }
});
