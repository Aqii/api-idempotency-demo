const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { createApp } = require("../src/app");
let server, base;
before(async () => { server = createApp(); await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());
const post = async (body, key) => {
  const res = await fetch(base + "/orders", { method: "POST",
    headers: { "Content-Type": "application/json",
               ...(key ? { "Idempotency-Key": key } : {}) },
    body: JSON.stringify(body) });
  return { status: res.status, replay: res.headers.get("idempotent-replay"),
           json: await res.json() };
};

test("retry with same key replays, creating one order", async () => {
  const first = await post({ item: "book", quantity: 1 }, "key-1");
  const retry = await post({ item: "book", quantity: 1 }, "key-1");
  assert.equal(first.status, 201);
  assert.equal(retry.status, 201);
  assert.equal(retry.replay, "true");
  assert.equal(retry.json.order.id, first.json.order.id);
});
test("same key with different payload conflicts", async () => {
  await post({ item: "pen" }, "key-2");
  assert.equal((await post({ item: "pencil" }, "key-2")).status, 409);
});
test("missing key is rejected", async () => {
  assert.equal((await post({ item: "book" })).status, 400);
});
