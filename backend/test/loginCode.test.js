import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import bcrypt from "bcryptjs";
import { startTestDb, stopTestDb, getApp, clearDb } from "./helpers.js";

const EMAIL = "owner@test.local";
const PASSWORD = "correct-horse-1";

// The mail service is replaced, so no test can ever send a real email.
const outbox = [];
let mailWorks = true;
const realFetch = globalThis.fetch;
const fakeFetch = async (url, options) => {
  assert.match(String(url), /^https:\/\/api\.resend\.com\//);
  if (!mailWorks) {
    return Response.json({ name: "application_error", message: "down" }, { status: 500 });
  }
  outbox.push(JSON.parse(options.body));
  return Response.json({ id: "test" });
};

let app;
let Admin;
let LoginCode;
before(async () => {
  await startTestDb();
  process.env.RESEND_API_KEY = "re_test";
  globalThis.fetch = fakeFetch;
  app = await getApp();
  ({ default: Admin } = await import("../src/models/admin.js"));
  ({ default: LoginCode } = await import("../src/models/LoginCode.js"));
});
after(async () => {
  globalThis.fetch = realFetch;
  await stopTestDb();
});
beforeEach(async () => {
  await clearDb();
  outbox.length = 0;
  mailWorks = true;
  await Admin.create({ email: EMAIL, password: await bcrypt.hash(PASSWORD, 4) });
});

const login = (password = PASSWORD) =>
  request(app).post("/api/auth/login").send({ email: EMAIL, password });
const verify = (challenge, code) =>
  request(app).post("/api/auth/login/verify").send({ challenge, code });
const me = (token) =>
  request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
const lastCode = () => outbox.at(-1).text.match(/\b\d{6}\b/)[0];
const wrongCode = () => (lastCode() === "000000" ? "111111" : "000000");
// Moves codes into the past, as if the time had really gone by.
const age = (ms) =>
  LoginCode.collection.updateMany({}, [
    { $set: { createdAt: { $subtract: ["$createdAt", ms] }, expiresAt: { $subtract: ["$expiresAt", ms] } } },
  ]);

test("right password emails a code and returns no session", async () => {
  const res = await login();
  assert.equal(res.status, 200);
  assert.equal(res.body.needsCode, true);
  assert.equal(res.body.token, undefined);
  assert.equal(outbox.length, 1);
  assert.deepEqual([outbox[0].to].flat(), [EMAIL]);
  assert.equal(JSON.stringify(res.body).includes(lastCode()), false);
  const saved = await LoginCode.findOne().lean();
  assert.equal(JSON.stringify(saved).includes(lastCode()), false, "only the hash is stored");
});

test("wrong password sends no email", async () => {
  assert.equal((await login("nope")).status, 400);
  assert.equal(outbox.length, 0);
});

test("password plus code opens a session, once", async () => {
  const { challenge } = (await login()).body;
  const res = await verify(challenge, lastCode());
  assert.equal(res.status, 200);
  assert.equal((await me(res.body.token)).status, 200);
  const again = await verify(challenge, lastCode());
  assert.equal(again.status, 400);
  assert.equal(again.body.token, undefined);
});

test("the same code sent twice at once opens one session", async () => {
  const { challenge } = (await login()).body;
  const both = await Promise.all([verify(challenge, lastCode()), verify(challenge, lastCode())]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 400]);
});

test("the half-way token is not a session, and a session is not a half-way token", async () => {
  const { challenge } = (await login()).body;
  assert.equal((await me(challenge)).status, 401);
  assert.equal((await request(app).get("/api/contact").set("Authorization", `Bearer ${challenge}`)).status, 401);
  const { token } = (await verify(challenge, lastCode())).body;
  assert.equal((await verify(token, lastCode())).body.restart, true);
});

test("five wrong codes burn the code", async () => {
  const { challenge } = (await login()).body;
  const wrong = wrongCode();
  for (let i = 0; i < 4; i += 1) {
    const res = await verify(challenge, wrong);
    assert.equal(res.status, 400);
    assert.equal(res.body.restart, undefined);
  }
  assert.equal((await verify(challenge, wrong)).body.restart, true);
  assert.equal((await verify(challenge, lastCode())).status, 400);
  // Burned less than a minute ago: no new code yet, and no old one handed back.
  assert.equal((await login()).status, 429);
});

test("badly formed codes and challenges are refused", async () => {
  const { challenge } = (await login()).body;
  for (const code of [undefined, 123456, "12345", { $ne: null }]) {
    assert.equal((await verify(challenge, code)).status, 400);
  }
  for (const bad of [undefined, "", "abc", { $ne: null }]) {
    assert.equal((await verify(bad, lastCode())).status, 400);
  }
  assert.equal((await verify(challenge, lastCode())).status, 200, "none of that used up the code");
});

test("a code stops working after 10 minutes", async () => {
  const { challenge } = (await login()).body;
  await age(10 * 60 * 1000 + 1000);
  assert.equal((await verify(challenge, lastCode())).body.restart, true);
});

test("logging in again within a minute sends nothing new and keeps the code", async () => {
  await login();
  const second = await login();
  assert.equal(second.status, 200);
  assert.equal(outbox.length, 1);
  assert.ok(second.body.resendInSeconds > 0 && second.body.resendInSeconds <= 60);
  assert.equal((await verify(second.body.challenge, lastCode())).status, 200);
});

test("a new code replaces the old one", async () => {
  const first = (await login()).body.challenge;
  const oldCode = lastCode();
  await age(61 * 1000);
  const second = (await login()).body.challenge;
  assert.equal(outbox.length, 2);
  assert.equal((await verify(first, oldCode)).status, 400);
  assert.equal((await verify(second, lastCode())).status, 200);
});

test("no more than 10 codes an hour", async () => {
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await login()).status, 200);
    await age(61 * 1000);
  }
  assert.equal((await login()).status, 429);
  assert.equal(outbox.length, 10);
});

test("if the email can't be sent, login fails clearly and can be retried", async () => {
  mailWorks = false;
  const res = await login();
  assert.equal(res.status, 502);
  assert.equal(res.body.challenge, undefined);
  mailWorks = true;
  assert.equal((await login()).body.needsCode, true);
});

test("a password change kills codes already sent", async () => {
  const { challenge } = (await login()).body;
  const loginCode = lastCode();
  await request(app).post("/api/auth/forgot-password").send({ email: EMAIL });
  const { body } = await request(app).post("/api/auth/verify-otp").send({ email: EMAIL, otp: lastCode() });
  const reset = await request(app).post("/api/auth/reset-password")
    .send({ resetToken: body.resetToken, newPassword: "a-new-password-9" });
  assert.equal(reset.status, 200);
  assert.equal((await verify(challenge, loginCode)).status, 400);
});
