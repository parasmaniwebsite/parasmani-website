import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { startTestDb, stopTestDb, getApp } from "./helpers.js";

let app;
before(async () => { await startTestDb(); app = await getApp(); });
after(stopTestDb);

test("GET /health is ok", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: "ok" });
});
