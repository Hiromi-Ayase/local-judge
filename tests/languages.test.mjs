import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { build } from "esbuild";
import { installWorkers, site } from "./browser-workers.mjs";

test(
  "All four language adapters judge real source with the deployed toolchains",
  { timeout: 900000 },
  async (t) => {
    globalThis.document = { baseURI: site.href };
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
      define: {
        "import.meta.env.BASE_URL": JSON.stringify("./"),
        "import.meta.url": JSON.stringify(site.href),
      },
    });
    const { languages, judge, loadProblem, loadStarter } = await import(
      "data:text/javascript;base64," +
        Buffer.from(bundled.outputFiles[0].contents).toString("base64")
    );
    const signal = new AbortController().signal;
    installWorkers(true);
    const catalog = JSON.parse(
      await readFile(new URL("problems/catalog.json", site)),
    );
    const ids = catalog.categories.flatMap((category) =>
      category.problems.map((p) => p.id),
    );
    const problem = await loadProblem("aplusb", signal);
    const otherProblems = await Promise.all(
      ids
        .filter((id) => id !== problem.id)
        .map((id) => loadProblem(id, signal)),
    );
    const invalid = {
      cpp17: "int main( {",
      rust: "fn main( {",
      java: "public class Main { void broken( }",
      python: "def (",
    };
    for (const id of Object.keys(invalid)) {
      await t.test(id, async (subtest) => {
        subtest.after(installWorkers(id === "rust"));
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
          const checkLarge =
            ["unionfind", "static_range_sum"].includes(task.id) ||
            (id === "java" && ["matrix_det", "line_add_get_min"].includes(task.id));
          // judge.test.mjs also runs every C++ starter with its official checker.
          if (id === "cpp17" && !checkLarge) continue;
          assert.ok(
            task.starters.includes(language.entryFile),
            task.id + "/" + id,
          );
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
                task.samples.includes(c.name) ||
                (checkLarge && c.name === "max_random_00"),
            ),
            task.timeLimitMs,
            signal,
            () => {},
            (_, result) =>
              assert.equal(
                result.status,
                "AC",
                task.id + ": " + (result.stderr || result.message),
              ),
            task.checkerPath,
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
    await t.test(
      "case limits, cancellation and fresh state without shared memory",
      async () => {
        installWorkers(false);
        const language = languages.find((l) => l.id === "python");
        const source = `import sys
mode = input()
if mode == "loop":
    while True: pass
elif mode == "output": print("x" * 10000)
elif mode == "exit": sys.exit(3)
else: print("ok")
`;
        const program = await language.prepare(
          { "main.py": source },
          signal,
          () => {},
        );
        const run = (input, timeMs = 2000, s = signal) =>
          program.runCase(input + "\n", { timeMs, outputBytes: 512 }, s);
        assert.equal((await run("output")).status, "OLE");
        assert.equal((await run("exit")).status, "RE");
        assert.equal((await run("loop", 100)).status, "TLE");
        const abort = new AbortController();
        const stopped = run("loop", 2000, abort.signal);
        abort.abort();
        await assert.rejects(stopped, { name: "AbortError" });
        assert.equal((await run("normal")).output, "ok\n");
        await assert.rejects(
          languages
            .find((l) => l.id === "rust")
            .prepare({ "main.rs": "fn main() {}" }, signal, () => {}),
          (error) =>
            error.verdict === "IE" && /クロスオリジン分離/.test(error.message),
        );
      },
    );
  },
);
