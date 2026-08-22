import assert from "node:assert/strict";
import test from "node:test";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Threadfall adventure creator", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Threadfall/);
  assert.match(html, /Pull one thread/);
  assert.match(html, /Create your adventure/);
  assert.match(html, /Shape the world/);
  assert.doesNotMatch(html, /codex-preview|vinext-starter|Starter Project/i);
});

test("server-renders the asset lab", async () => {
  const response = await render("/lab");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /THE DIRECTOR&#x27;S WORKBENCH/);
  assert.match(html, /496/);
  assert.match(html, /THREADFALL/);
});
