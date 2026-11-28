import assert from "node:assert/strict";
import { test } from "node:test";
import { Worker } from "node:worker_threads";
import { readFile, readdir } from "node:fs/promises";
import { once } from "node:events";
import { createServer } from "vite";
import { matches, judge } from "../src/judge/judge.ts";
import { fetchFromVite } from "./vite-fetch.mjs";

// Adapt just the browser transport. The modules under test are the actual
// compiler and runner emitted by Vite, with the same Wasm and sysroot as the UI.
const site = new URL("../dist/", import.meta.url);
async function startWorker(t, name) {
  const directory = new URL("assets/", site);
  const file = (await readdir(directory)).find(
    (f) => f.startsWith(name + ".worker-") && f.endsWith(".js"),
  );
  assert.ok(file, `Build first: missing ${name} worker`);
  const worker = new Worker(new URL("./worker-host.mjs", import.meta.url), {
    workerData: new URL(file, directory).href,
  });
  t?.after(() => worker.terminate());
  return worker;
}
async function compile(worker, files) {
  return new Promise((resolve, reject) => {
    function message(reply) {
      if (reply.kind === "compiled" || reply.kind === "error") {
        worker.off("message", message);
        worker.off("error", reject);
        resolve(reply);
      }
    }
    worker.on("message", message);
    worker.once("error", reject);
    worker.postMessage({
      files,
      base: new URL("toolchain/", site).href,
    });
  });
}
async function execute(module, input, outputBytes = 131072) {
  const worker = await startWorker(undefined, "runner");
  try {
    const ready = once(worker, "message");
    worker.postMessage({
      kind: "prepare",
      program: { module },
      input,
      outputBytes,
    });
    assert.equal((await ready)[0].kind, "ready");
    const done = once(worker, "message");
    worker.postMessage({ kind: "execute" });
    return (await done)[0].result;
  } finally {
    await worker.terminate();
  }
}

test(
  "compiler assets served by Vite dev compile and run A + B",
  { timeout: 90000 },
  async (t) => {
    const server = await createServer({
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    t.after(() => server.close());
    const toolchain = await fetchFromVite(
      server,
      new URL("../public/toolchain/clang.js", import.meta.url),
    );
    assert.equal(toolchain.status, 200);
    assert.equal(
      toolchain.headers.get("Cross-Origin-Opener-Policy"),
      "same-origin",
    );
    assert.equal(
      toolchain.headers.get("Cross-Origin-Embedder-Policy"),
      "require-corp",
    );
    assert.match(await toolchain.text(), /runLLVM/);
    t.mock.method(globalThis, "fetch", (url) => fetchFromVite(server, url));
    const { commands } = await import("../public/toolchain/clang.js");
    const compileCpp = commands["clang++"];
    await compileCpp(undefined, {}, { fetchProgress() {} });
    const files = await compileCpp(
      ["-std=c++17", "-fno-exceptions", "main.cpp", "-o", "sum.wasm"],
      {
        "main.cpp":
          '#include <cstdio>\nint main(){int a,b; if(scanf("%d%d",&a,&b)==2) printf("%d\\n",a+b);}',
      },
    );
    const result = await execute(
      await WebAssembly.compile(files["sum.wasm"]),
      "17 25\n",
    );
    assert.equal(result.status, "OK");
    assert.equal(result.output, "42\n");
  },
);

test(
  "C++17 headers, standard input to EOF, independent stderr and compile diagnostics",
  { timeout: 90000 },
  async (t) => {
    const compiler = await startWorker(t, "compiler");
    const compiled = await compile(compiler, {
      "main.cpp":
        '#include <iostream>\n#include "sum.hpp"\nint main(){long long x; while(std::cin>>x)add(x);std::cerr<<"log";std::cout<<sum<<"\\n";}',
      "sum.hpp":
        "#include <vector>\nlong long sum=0;void add(long long v){std::vector<long long> a{v};sum+=a[0];}",
    });
    assert.equal(compiled.kind, "compiled", compiled.message);
    for (const [input, expected] of [
      ["1\n2 3\n", "6"],
      ["-4", "-4"],
      ["", "0"],
    ]) {
      const result = await execute(compiled.program.module, input);
      assert.equal(result.status, "OK");
      assert.ok(matches(result.output, expected));
      assert.equal(result.stderr, "log");
    }
    const error = await compile(compiler, { "main.cpp": "int main( {" });
    assert.equal(error.verdict, "CE");
    assert.match(error.message, /error:/);
  },
);

test("judge compares the entire stdout before truncating its display", async () => {
  const prefix = "x".repeat(5000);
  let preparations = 0,
    executions = 0;
  const adapter = {
    async prepare() {
      preparations++;
      return {
        async runCase() {
          executions++;
          return {
            status: "OK",
            elapsed: 1,
            output: prefix + " A",
            stderr: "B",
            message: "",
          };
        },
      };
    },
  };
  const results = [];
  await judge(
    adapter,
    {},
    [
      { name: "ok", input: "", expected: prefix + "\nA" },
      { name: "wrong", input: "", expected: prefix + " B" },
    ],
    2000,
    new AbortController().signal,
    () => {},
    (_, r) => results.push(r),
  );
  assert.deepEqual(
    results.map((r) => r.status),
    ["AC", "WA"],
  );
  assert.equal(preparations, 1);
  assert.equal(executions, 2);
  assert.ok(results[0].output.length < prefix.length);
  assert.ok(matches("1 \t 2\r\n", "1 2"));
  assert.ok(!matches("1\u00a02", "1 2"));
});

test("stopping the last case does not record a result for that case", async () => {
  const controller = new AbortController();
  let disposed = 0;
  const adapter = {
    async prepare() {
      return {
        async runCase(input) {
          if (input === "last") controller.abort();
          return {
            status: "OK",
            elapsed: 1,
            output: input,
            stderr: "",
            message: "",
          };
        },
        dispose() {
          disposed++;
        },
      };
    },
  };
  const results = [];
  await assert.rejects(
    judge(
      adapter,
      {},
      ["first", "last"].map((input) => ({
        name: input,
        input,
        expected: input,
      })),
      2000,
      controller.signal,
      () => {},
      (_, result) => results.push(result.status),
    ),
    { name: "AbortError" },
  );
  assert.deepEqual(results, ["AC"]);
  assert.equal(disposed, 1);
});

test(
  "Clang compiles bits/stdc++.h alongside ACL and saved headers",
  { timeout: 90000 },
  async (t) => {
    const built = await compile(await startWorker(t, "compiler"), {
      "main.cpp": `#include <bits/stdc++.h>
#include "check.hpp"
#include <atcoder/all>
#include <atcoder/dsu>
int main() {
  std::vector<int> values(2);
  for (int& v : values) if (!(std::cin >> v)) return 3;
  std::sort(values.begin(), values.end());
  std::priority_queue<int> queue(values.begin(), values.end());
  atcoder::dsu sets(3);
  sets.merge(0, 1);
  atcoder::modint::set_mod(2147483647);
  atcoder::modint x = queue.top(), y = values.front();
  std::cout << sets.size(0) << ' ' << (x*y).val() << '\\n';
  std::cerr << "ok";
}`,
      "check.hpp":
        "#include <bits/stdc++.h>\n#ifndef __clang__\n#error expected Clang\n#endif\n",
    });
    assert.equal(built.kind, "compiled", built.message);
    const result = await execute(
      built.program.module,
      "2147483646 2147483646\n",
    );
    assert.equal(result.status, "OK", result.message);
    assert.equal(result.output, "2 1\n");
    assert.equal(result.stderr, "ok");
  },
);

test(
  "Clang runs signed and unsigned 128-bit arithmetic",
  { timeout: 90000 },
  async (t) => {
    const files = {
      "main.cpp": `#include <bits/stdc++.h>
using I = __int128;
using U = unsigned __int128;
int main() {
  unsigned long long n;
  if (scanf("%llu", &n) != 1) return 1;
  U x = U(n) * n;
  I y = -(I(1) << 100) - 9;
  printf("%llu %llu %lld\\n", (unsigned long long)(x >> 64),
         (unsigned long long)(x % 1000000007), (long long)(y % 97));
}`,
    };
    const built = await compile(await startWorker(t, "compiler"), files);
    assert.equal(built.kind, "compiled", built.message);
    const n = (1n << 64n) - 1n;
    const result = await execute(built.program.module, n + "\n");
    assert.equal(result.status, "OK", result.message);
    assert.equal(
      result.output,
      `${(n * n) >> 64n} ${(n * n) % 1000000007n} ${(-(1n << 100n) - 9n) % 97n}\n`,
    );
  },
);

test("each C++ starter passes its official samples through the problem's checker", async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const { judge } = await server.ssrLoadModule("/src/judge/judge.ts");
  const { loadProblem, loadStarter } =
    await server.ssrLoadModule("/src/problems.ts");
  t.mock.method(
    globalThis,
    "fetch",
    async (path) =>
      new Response(await readFile(new URL(path.replace(/^\//, ""), site))),
  );
  const assets = await readdir(new URL("assets/", site));
  const checkerWorker = new URL(
    "assets/" + assets.find((f) => f.startsWith("checker.worker-")),
    site,
  );
  const original = globalThis.Worker;
  t.after(() => {
    globalThis.Worker = original;
  });
  globalThis.Worker = class {
    constructor(url) {
      assert.match(url.pathname, /checker.worker/);
      this.thread = new Worker(new URL("./worker-host.mjs", import.meta.url), {
        workerData: checkerWorker.href,
      });
      this.thread.on("message", (data) => this.onmessage({ data }));
      this.thread.on("error", (error) => this.onerror(error));
    }
    postMessage(data) {
      this.thread.postMessage(data);
    }
    terminate() {
      return this.thread.terminate();
    }
  };
  const compiler = await startWorker(t, "compiler");
  const cpp = {
    async prepare(files) {
      const built = await compile(compiler, files);
      assert.equal(built.kind, "compiled", built.message);
      return {
        runCase: (input, limits) =>
          execute(built.program.module, input, limits.outputBytes),
      };
    },
  };
  const signal = new AbortController().signal;
  const { categories } = JSON.parse(
    await readFile(new URL("problems/catalog.json", site), "utf8"),
  );
  for (const { id } of categories.flatMap((c) => c.problems)) {
    const p = await loadProblem(id, signal);
    const source = await loadStarter(p, "main.cpp", signal);
    assert.ok(source.trim(), id);
    const samples = p.cases.filter((c) => p.samples.includes(c.name));
    assert.ok(samples.length, id);
    await judge(
      cpp,
      { "main.cpp": source },
      samples,
      p.timeLimitMs,
      signal,
      () => {},
      (i, result) =>
        assert.equal(result.status, "AC", id + " " + samples[i].name),
      p.checkerPath,
    );
  }

  // The reference and the participant may choose different edges of equal cost.
  for (const [id, input, expected, alternative, wrong] of [
    [
      "shortest_path",
      "4 4 0 3\n0 1 1\n1 3 1\n0 2 1\n2 3 1\n",
      "2 2\n0 1\n1 3\n",
      "2 2\n0 2\n2 3\n",
      "2 1\n0 3\n",
    ],
    [
      "minimum_spanning_tree",
      "3 3\n0 1 1\n1 2 1\n0 2 1\n",
      "2\n0 1\n",
      "2\n1 2\n",
      "2\n1 1\n",
    ],
  ]) {
    const p = await loadProblem(id, signal);
    assert.ok(p.checkerPath);
    const outputs = [alternative, wrong, ""];
    const adapter = {
      async prepare() {
        return {
          async runCase() {
            return {
              status: "OK",
              elapsed: 0,
              output: outputs.shift(),
              stderr: "",
              message: "",
            };
          },
        };
      },
    };
    const results = [];
    await judge(
      adapter,
      {},
      Array.from({ length: 3 }, () => ({ name: id, input, expected })),
      p.timeLimitMs,
      signal,
      () => {},
      (_, r) => results.push(r.status),
      p.checkerPath,
    );
    assert.deepEqual(results, ["AC", "WA", "WA"]);
  }
});
