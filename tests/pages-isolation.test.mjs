import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync(
  new URL("../vendor/coi-serviceworker/coi-serviceworker.js", import.meta.url),
  "utf8",
);
const previousURL = "https://example.test/local-judge/coi-serviceworker.js";
const scriptURL = previousURL + "?v=new";

test("Pages reloads once, after its own worker controls the page", async () => {
  const registration = new EventTarget();
  const workers = new EventTarget();
  let registrations = 0;
  workers.register = async (url) => {
    assert.equal(url, scriptURL);
    registrations++;
    return registration;
  };
  let reloads = 0;
  const window = {
    isSecureContext: true,
    crossOriginIsolated: false,
    document: { currentScript: { src: scriptURL } },
    location: { reload: () => reloads++ },
    history: {
      state: { route: "problem" },
      replaceState(state) { this.state = state; },
    },
  };
  const loadPage = () =>
    runInNewContext(script, { window, navigator: { serviceWorker: workers } });

  await loadPage();
  registration.dispatchEvent(new Event("updatefound"));
  assert.equal(reloads, 0);
  workers.controller = { scriptURL: previousURL };
  workers.dispatchEvent(new Event("controllerchange"));
  assert.equal(reloads, 0);
  workers.controller = { scriptURL };
  workers.dispatchEvent(new Event("controllerchange"));
  workers.dispatchEvent(new Event("controllerchange"));
  assert.equal(reloads, 1);

  // A browser that stays unisolated after the reload must not loop.
  await loadPage();
  assert.equal(registrations, 2);
  assert.equal(reloads, 1);

  // A visit with an active registration can start out uncontrolled.
  workers.controller = null;
  let claims = 0;
  registration.active = {
    scriptURL,
    postMessage({ type }) {
      assert.equal(type, "claim");
      claims++;
    },
  };
  await loadPage();
  assert.equal(claims, 1);
  assert.equal(reloads, 1);
  workers.controller = { scriptURL };
  workers.dispatchEvent(new Event("controllerchange"));
  assert.equal(reloads, 2);

  window.crossOriginIsolated = true;
  await loadPage();
  assert.equal(registrations, 3);
  assert.equal(reloads, 2);
  assert.deepEqual(Object.keys(window.history.state), ["route"]);
  assert.equal(window.history.state.route, "problem");

  workers.controller = { scriptURL: previousURL };
  await loadPage();
  assert.equal(registrations, 4);
  assert.equal(reloads, 2);

  window.crossOriginIsolated = false;
  workers.controller = { scriptURL };
  await loadPage();
  assert.equal(reloads, 3);
});

test("the Pages worker claims clients and serves Safari-compatible headers", async () => {
  const handlers = new Map();
  let claims = 0;
  const self = {
    addEventListener: (name, handler) => handlers.set(name, handler),
    clients: {
      async claim() { claims++; },
    },
  };
  runInNewContext(script, {
    self,
    Headers,
    Response,
    fetch: async () =>
      new Response("page", { headers: { "Content-Type": "text/html" } }),
  });
  const pending = [];
  const waitUntil = (promise) => pending.push(promise);
  handlers.get("activate")({ waitUntil });
  handlers.get("message")({ data: { type: "claim" }, waitUntil });
  await Promise.all(pending);
  assert.equal(claims, 2);

  // A tab with the previous client may still send this message after an update.
  handlers.get("message")({ data: { type: "coepCredentialless", value: true } });
  let response;
  handlers.get("fetch")({
    request: new Request(scriptURL),
    respondWith: (promise) => { response = promise; },
  });
  const page = await response;
  assert.equal(page.headers.get("Cross-Origin-Opener-Policy"), "same-origin");
  assert.equal(page.headers.get("Cross-Origin-Embedder-Policy"), "require-corp");
  assert.equal(page.headers.get("Content-Type"), "text/html");
  assert.equal(await page.text(), "page");
});
