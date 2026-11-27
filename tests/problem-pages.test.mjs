import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { copy } from "../src/locale.ts";
import { fetchFromVite } from "./vite-fetch.mjs";

test("the local statement and submission pages render the published data", async (t) => {
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null },
    esbuild: { jsx: "automatic" },
  });
  t.after(() => server.close());
  const { ProblemList } = await server.ssrLoadModule("/src/ProblemList.tsx");
  const { ProblemStatement } = await server.ssrLoadModule(
    "/src/ProblemStatement.tsx",
  );
  const { loadCase } = await server.ssrLoadModule("/src/judge/judge.ts");
  const { loadProblem, loadStarter } =
    await server.ssrLoadModule("/src/problems.ts");
  const publicDir = new URL("../public/", import.meta.url);
  t.mock.method(globalThis, "fetch", (path) =>
    fetchFromVite(server, new URL(path.replace(/^\//, ""), publicDir)),
  );
  const { SubmissionList, SubmissionDetail } = await server.ssrLoadModule(
    "/src/SubmissionViews.tsx",
  );
  const { categories } = JSON.parse(
    await readFile(
      new URL("../public/problems/catalog.json", import.meta.url),
      "utf8",
    ),
  );
  const problems = categories.flatMap((category) => category.problems);
  const manifest = JSON.parse(
    await readFile(new URL("../catalog.json", import.meta.url), "utf8"),
  );
  const selection = (catalog) =>
    catalog.map(({ id, title, problems }) => ({
      id,
      title,
      problems: problems.map((p) => p.id),
    }));
  assert.deepEqual(selection(categories), selection(manifest.categories));
  assert.equal(new Set(problems.map((p) => p.id)).size, problems.length);
  const signal = new AbortController().signal;
  for (const summary of problems) {
    assert.deepEqual(Object.keys(summary).sort(), [
      "id",
      "officialCaseCount",
      "timeLimitMs",
      "title",
    ]);
    const problem = await loadProblem(summary.id, signal);
    assert.deepEqual(
      Object.fromEntries(
        Object.keys(summary).map((key) => [key, problem[key]]),
      ),
      summary,
    );
    assert.equal(summary.officialCaseCount, problem.cases.length);
    const library = new URL(`../library/${summary.id}/`, import.meta.url);
    assert.deepEqual(problem.starters, (await readdir(library)).sort());
    for (const file of problem.starters) {
      const source = await loadStarter(problem, file, signal);
      assert.equal(source, await readFile(new URL(file, library), "utf8"));
    }
    for (const [locale, t] of Object.entries(copy)) {
      const html = renderToStaticMarkup(
        createElement(ProblemStatement, { problem, locale, t }),
      );
      for (const heading of [
        t.description,
        t.constraints,
        t.inputFormat,
        t.outputFormat,
      ])
        assert.ok(html.includes(`<h2>${heading}</h2>`));
      assert.match(problem.statement[locale].constraints, /<math /);
      assert.doesNotMatch(html, /@\{(?:param|keyword|lang|example)\./);
    }
    for (const name of problem.samples) {
      const item = problem.cases.find((c) => c.name === name);
      const sample = await loadCase(item, new AbortController().signal);
      assert.equal(
        sample.input,
        await readFile(new URL(item.inputPath, publicDir), "utf8"),
      );
      assert.equal(
        sample.expected,
        await readFile(new URL(item.outputPath, publicDir), "utf8"),
      );
    }
  }
  for (const file of ["main.cpp", "main.rs", "Main.java", "main.py"]) {
    const generic = await loadStarter(
      { id: "no-starters", starters: [] },
      file,
      signal,
    );
    assert.equal(generic, "");
  }
  await t.test(
    "individual gzip cases also work when decoded by the HTTP server",
    async (t) => {
      t.mock.method(globalThis, "fetch", async (url) =>
        url.endsWith(".in.gz")
          ? new Response(gzipSync("1 2\n"))
          : new Response("3\n", { headers: { "Content-Encoding": "gzip" } }),
      );
      const actual = await loadCase(
        { name: "sum", inputPath: "case.in.gz", outputPath: "case.out.gz" },
        signal,
      );
      assert.deepEqual(actual, {
        name: "sum",
        input: "1 2\n",
        expected: "3\n",
      });
    },
  );
  const props = { locale: "ja", t: copy.ja, stop() {} };
  const s = {
    id: "abc123",
    submitted: 1000,
    problemId: "aplusb",
    problem: "A + B",
    languageId: "cpp17",
    language: "C++17",
    entryFile: "main.cpp",
    files: { "main.cpp": "int main() {}" },
    bytes: 13,
    group: "official",
    total: 2,
    verdict: "WA",
    cases: [
      { name: "example_00", status: "AC", elapsed: 1 },
      { name: "example_01", status: "WA", elapsed: 2 },
    ],
  };
  const problemsPage = renderToStaticMarkup(
    createElement(ProblemList, {
      categories,
      locale: "ja",
      t: copy.ja,
      items: [
        { ...s, verdict: "AC", group: "custom" },
        { ...s, problemId: "unionfind", verdict: "AC" },
      ],
    }),
  );
  for (const category of categories) {
    assert.ok(
      problemsPage.includes(
        `id="category-${category.id}">${category.title.ja}</h2>`,
      ),
    );
  }
  for (const problem of problems) {
    assert.ok(problemsPage.includes(`href="#/problems/${problem.id}"`));
    assert.ok(problemsPage.includes(problem.title));
  }
  assert.equal(problemsPage.match(/verdict-AC/g)?.length, 1);
  assert.match(problemsPage, /問題一覧/);
  assert.match(problemsPage, /未提出/);
  const list = renderToStaticMarkup(
    createElement(SubmissionList, { ...props, items: [s] }),
  );
  assert.match(list, /href="#\/submissions\/abc123"/);
  assert.ok(list.includes(copy.ja.clearSubmissions));
  assert.ok(list.includes(`${copy.ja.remove} · A + B #abc123`));
  const pending = { ...s, total: 11, cases: [], verdict: "WJ" };
  for (const [progress, count] of [
    [{ phase: "loading", percent: 85 }, "(0/11)"],
    [{ phase: "compiling" }, "(0/11)"],
    [{ phase: "running", index: 0, total: 11 }, "(1/11)"],
    [{ phase: "running", index: 9, total: 11 }, "(10/11)"],
  ]) {
    for (const view of [
      createElement(SubmissionList, { ...props, items: [pending], progress }),
      createElement(SubmissionDetail, { ...props, s: pending, progress }),
    ]) {
      const html = renderToStaticMarkup(view);
      assert.ok(html.includes(">WJ</span>"));
      assert.ok(html.includes(`>${count}</span><button`));
      assert.doesNotMatch(html, /85%|ケースを実行中|コンパイル中/);
      assert.ok(html.includes(`>${copy.ja.stop}</button>`));
    }
  }
  const detail = renderToStaticMarkup(
    createElement(SubmissionDetail, { ...props, s }),
  );
  for (const status of ["WA", "TLE", "RE", "OLE"]) {
    const partial = {
      ...pending,
      cases: [
        { name: "first", status, elapsed: 1 },
        { name: "second", status: "AC", elapsed: 1 },
      ],
    };
    const progress = { phase: "running", index: 2, total: 11 };
    for (const view of [
      createElement(SubmissionList, { ...props, items: [partial], progress }),
      createElement(SubmissionDetail, { ...props, s: partial, progress }),
    ]) {
      const html = renderToStaticMarkup(view);
      assert.match(
        html,
        new RegExp(`>${status}</span><span class="live-status"`),
      );
      assert.ok(html.includes(">(3/11)</span>"));
    }
  }
  const interrupted = renderToStaticMarkup(
    createElement(SubmissionList, {
      ...props,
      items: [{ ...s, verdict: "stopped" }],
    }),
  );
  assert.ok(interrupted.includes('title="中断">AB</span>'));
  assert.doesNotMatch(interrupted, /class="live-status"/);
  for (const text of [
    "提出情報",
    "ジャッジ結果",
    "ソースコード",
    "example_00",
    "example_01",
    "1 / 2",
    "2 ms",
  ])
    assert.ok(detail.includes(text));
  assert.doesNotMatch(detail, /期待出力|実際の出力|標準エラー/);
  const archivedDetail = renderToStaticMarkup(
    createElement(SubmissionDetail, {
      ...props,
      s: {
        ...s,
        languageId: "cpp17-gcc",
        language: "C++17 · GCC 14.2",
        verdict: "CE",
        diagnostic: "error: '__int128' is not supported on this target",
      },
    }),
  );
  assert.ok(archivedDetail.includes("C++17 · GCC 14.2"));
  assert.ok(archivedDetail.includes("is not supported on this target"));
});
