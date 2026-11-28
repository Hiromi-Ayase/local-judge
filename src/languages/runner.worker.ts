import type { RunReply, RunRequest } from "./protocol";
import type { ExecutionResult } from "../judge/types";
import { prepareProcess } from "./wasi";
const send = (reply: RunReply) => self.postMessage(reply);
let execute: (() => ExecutionResult) | undefined;
self.onmessage = async ({ data }: MessageEvent<RunRequest>) => {
  if (data.kind === "prepare") {
    try {
      execute = await prepareProcess(
        data.program,
        data.input,
        data.outputBytes,
      );
      send({ kind: "ready" });
    } catch (error) {
      send({
        kind: "done",
        result: {
          status: "RE",
          elapsed: 0,
          output: "",
          stderr: "",
          message: String(error),
        },
      });
    }
  } else if (execute) {
    send({ kind: "done", result: execute() });
  }
};
