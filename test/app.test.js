const { test } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/app");

async function startServer(t) {
  const server = app.listen(0, "127.0.0.1");

  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  return "http://127.0.0.1:" + server.address().port;
}

test("GET / returns the application welcome message", async (t) => {
  const baseUrl = await startServer(t);
  const response = await fetch(baseUrl);

  assert.equal(response.status, 200);
  assert.match(await response.text(), /application is running/i);
});

test("GET /health returns a healthy JSON response", async (t) => {
  const baseUrl = await startServer(t);
  const response = await fetch(baseUrl + "/health");

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /application\/json/);
  assert.deepEqual(await response.json(), { status: "UP" });
});

test("unknown routes return 404", async (t) => {
  const baseUrl = await startServer(t);
  const response = await fetch(baseUrl + "/not-a-route");

  assert.equal(response.status, 404);
});
