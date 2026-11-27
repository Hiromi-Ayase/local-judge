import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { installBrowser } from "./forge-host.mjs";
import { site } from "./forge-site.mjs";

test(
  "Rust, Java and Python judge real source with the deployed toolchains",
  { timeout: 240000 },
  async (t) => {
    const cache = await mkdtemp(join(tmpdir(), "casebench-test-"));
    t.after(() => rm(cache, { recursive: true, force: true }));
    installBrowser(cache);
    globalThis.document = { baseURI: site };
    const bundled = await build({
      stdin: {
        contents:
          'export { languages } from "./src/languages/index.ts"; export { judge } from "./src/judge/judge.ts"; export { loadProblem, loadStarter } from "./src/problems.ts";',
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      platform: "browser",
      format: "esm",
      target: "es2022",
      define: { "import.meta.env.BASE_URL": JSON.stringify("./") },
    });
    const { languages, judge, loadProblem, loadStarter } = await import(
      "data:text/javascript;base64," +
        Buffer.from(bundled.outputFiles[0].contents).toString("base64")
    );
    const signal = new AbortController().signal;
    const [problem, ...otherProblems] = await Promise.all(
      ["aplusb", "unionfind", "static_range_sum"].map((id) =>
        loadProblem(id, signal),
      ),
    );
    const invalid = {
      rust: "fn main( {",
      java: "public class Main { void broken( }",
      python: "def (",
    };
    for (const id of Object.keys(invalid)) {
      await t.test(id, async () => {
        const language = languages.find((l) => l.id === id);
        const results = [];
        await judge(
          language,
          {
            [language.entryFile]: await loadStarter(
              problem,
              language.entryFile,
              signal,
            ),
          },
          [...problem.cases, { name: "wrong", input: "17\n25", expected: "0" }],
          problem.timeLimitMs,
          signal,
          () => {},
          (_, result) => results.push(result),
        );
        assert.deepEqual(
          results.map((r) => r.status),
          [...problem.cases.map(() => "AC"), "WA"],
        );
        assert.equal(results.at(-1).output.trim(), "42");
        for (const task of otherProblems) {
          await judge(
            language,
            {
              [language.entryFile]: await loadStarter(
                task,
                language.entryFile,
                signal,
              ),
            },
            task.cases.filter(
              (c) =>
                task.samples.includes(c.name) || c.name === "max_random_00",
            ),
            task.timeLimitMs,
            signal,
            () => {},
            (_, result) => assert.equal(result.status, "AC", task.id),
          );
        }
        await assert.rejects(
          language.prepare(
            { [language.entryFile]: invalid[id] },
            signal,
            () => {},
          ),
          (e) => e.verdict === "CE" && e.message.length > 0,
        );
      });
    }
  },
);
