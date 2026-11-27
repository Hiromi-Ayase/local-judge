import {
  WASI,
  ConsoleStdout,
  File,
  OpenFile,
  PreopenDirectory,
} from "@bjorn3/browser_wasi_shim";
import type { CheckerReply, CheckerRequest } from "./checker";

self.onmessage = ({ data }: MessageEvent<CheckerRequest>) => {
  let reply: CheckerReply;
  try {
    const encoder = new TextEncoder();
    const file = (text: string) =>
      new File(encoder.encode(text), { readonly: true });
    let diagnostic = "";
    const stderr = ConsoleStdout.lineBuffered((line) => {
      if (diagnostic.length < 4096) diagnostic += line + "\n";
    });
    // registerTestlibCmd expects argv in the order: input, participant output, reference answer.
    const wasi = new WASI(
      ["checker", "input", "output", "answer"],
      [],
      [
        new OpenFile(file("")),
        new ConsoleStdout(() => {}),
        stderr,
        new PreopenDirectory(
          ".",
          new Map([
            ["input", file(data.input)],
            ["output", file(data.output)],
            ["answer", file(data.expected)],
          ]),
        ),
      ],
      { debug: false },
    );
    const instance = new WebAssembly.Instance(data.module, {
      wasi_snapshot_preview1: wasi.wasiImport,
    });
    const code = wasi.start(
      instance as WebAssembly.Instance & {
        exports: { memory: WebAssembly.Memory; _start: () => void };
      },
    );
    // testlib distinguishes wrong answer, presentation error, extra tokens and unexpected EOF.
    if (code === 0 || [1, 2, 4, 8].includes(code))
      reply = { accepted: code === 0 };
    else
      reply = {
        error: diagnostic.trim() || `Checker exited with code ${code}`,
      };
  } catch (error) {
    reply = { error: String(error) };
  }
  self.postMessage(reply);
};
