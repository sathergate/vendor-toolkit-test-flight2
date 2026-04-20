import test from "node:test";
import assert from "node:assert/strict";
import { startServer } from "../app/index.js";

test("service exposes all integrated package-backed features", async () => {
  const server = startServer(0);
  await new Promise((resolve) => server.once("listening", resolve));

  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const searchRes = await fetch(`${base}/search?q=security`);
  assert.equal(searchRes.status, 200);
  const searchPayload = await searchRes.json();
  assert.equal(searchPayload.canSearch, true);
  assert.ok(Array.isArray(searchPayload.results));

  const secretDenied = await fetch(`${base}/secret`);
  assert.equal(secretDenied.status, 403);

  const secretAllowed = await fetch(`${base}/secret`, { headers: { "x-role": "admin" } });
  assert.equal(secretAllowed.status, 200);
  const secretPayload = await secretAllowed.json();
  assert.equal(secretPayload.roundTrip, "internal-api-key");

  const notifyDenied = await fetch(`${base}/notify`);
  assert.equal(notifyDenied.status, 403);

  const notifyAllowed = await fetch(`${base}/notify`, { headers: { "x-role": "admin" } });
  assert.equal(notifyAllowed.status, 200);

  server.close();
});
