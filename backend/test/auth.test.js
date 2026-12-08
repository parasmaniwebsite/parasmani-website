import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import bcrypt from "bcryptjs";
import { startTestDb, stopTestDb, getApp, clearDb, makeAdminToken } from "./helpers.js";

let app;
before(async () => { await startTestDb(); app = await getApp(); });
after(stopTestDb);
beforeEach(clearDb);

const seedAdmin = async () => {
  const { default: Admin } = await import("../src/models/admin.js");
  await Admin.create({ email: "owner@test.local", password: await bcrypt.hash("correct-horse-1", 10) });
};

const GENERIC = "Invalid email or password";

test("wrong email and wrong password give the same message", async () => {
  await seedAdmin();
  const a = await request(app).post("/api/auth/login").send({ email: "nobody@test.local", password: "x" });
  const b = await request(app).post("/api/auth/login").send({ email: "owner@test.local", password: "wrong" });
  assert.equal(a.status, 400);
  assert.equal(b.status, 400);
  assert.equal(a.body.message, GENERIC);
  assert.equal(b.body.message, GENERIC);
});

test("operator objects in email are rejected", async () => {
  await seedAdmin();
  const res = await request(app).post("/api/auth/login").send({ email: { $regex: "^o" }, password: "x" });
  assert.equal(res.status, 400);
  assert.equal(res.body.message, GENERIC);
});

test("correct login still works", async () => {
  await seedAdmin();
  const res = await request(app).post("/api/auth/login").send({ email: "owner@test.local", password: "correct-horse-1" });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
});

test("11th failed login in the window is rate limited (shared store)", async () => {
  await seedAdmin();
  let last;
  for (let i = 0; i < 11; i += 1) {
    last = await request(app).post("/api/auth/login").send({ email: "owner@test.local", password: "wrong" });
  }
  assert.equal(last.status, 429);
  const { default: RateLimit } = await import("../src/models/RateLimit.js");
  assert.ok(await RateLimit.countDocuments() >= 1, "counter lives in MongoDB");
});

test("register enforces password rules and never returns the hash", async () => {
  const token = await makeAdminToken();
  const weak = await request(app).post("/api/auth/register")
    .set("Authorization", `Bearer ${token}`).send({ email: "new@test.local", password: "abc" });
  assert.equal(weak.status, 400);

  const ok = await request(app).post("/api/auth/register")
    .set("Authorization", `Bearer ${token}`).send({ email: "new2@test.local", password: "a-strong-password-123" });
  assert.equal(ok.status, 201);
  assert.equal(JSON.stringify(ok.body).includes("password"), false);
});
