import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import express from "express";
import rateLimit from "express-rate-limit";
import { startTestDb, stopTestDb, getApp, clearDb } from "./helpers.js";

let app, Contact;
before(async () => {
  await startTestDb();
  app = await getApp();
  ({ default: Contact } = await import("../src/models/Contact.js"));
});
after(stopTestDb);
beforeEach(clearDb);

const real = {
  fullName: "Amit Shah", countryCode: "91", contactNumber: "9876543210",
  email: "amit@example.com", message: "Need 12.7mm copper tube, 200 m",
};

test("trust proxy: on Vercel with TRUST_PROXY unset, trust one hop", async () => {
  const { resolveTrustProxy } = await import("../src/utils/trustProxy.js");
  assert.equal(resolveTrustProxy({ VERCEL: "1" }), 1);
  assert.equal(resolveTrustProxy({ VERCEL: "1", TRUST_PROXY: "2" }), 2);
  assert.equal(resolveTrustProxy({}), false);
  assert.equal(resolveTrustProxy({ TRUST_PROXY: "1" }), 1);
  assert.equal(resolveTrustProxy({ TRUST_PROXY: "true" }), false);
});

test("contact limiter allows 20 per hour, blocks the 21st", async () => {
  let last;
  for (let i = 0; i < 21; i += 1) last = await request(app).post("/api/contact").send(real);
  assert.equal(last.status, 429);
  assert.equal(await Contact.countDocuments(), 20);
});

test("contact limiter fails open if the counter store errors", async () => {
  const { contactLimiterOptions } = await import("../src/middlewares/rateLimiters.js");
  const brokenStore = {
    init() {},
    increment: async () => { throw new Error("mongo blip"); },
    decrement: async () => {},
    resetKey: async () => {},
  };
  const mini = express();
  mini.post("/", rateLimit({ ...contactLimiterOptions, store: brokenStore }), (req, res) => res.status(201).end());
  const res = await request(mini).post("/");
  assert.equal(res.status, 201);
});

test("long country codes like +90392 are accepted", async () => {
  const res = await request(app).post("/api/contact").send({ ...real, countryCode: "90392" });
  assert.equal(res.status, 201);
  assert.equal((await Contact.findOne()).countryCode, "90392");
});

test("honeypot hit is kept as spam, not thrown away", async () => {
  const res = await request(app).post("/api/contact").send({ ...real, website: "x" });
  assert.equal(res.status, 201);
  const doc = await Contact.findOne();
  assert.ok(doc, "saved");
  assert.equal(doc.isSpam, true);
  assert.match(doc.spamReason, /hidden field/i);
});

test("lead alert waits at most 3 seconds", async () => {
  const { LEAD_ALERT_TIMEOUT_MS } = await import("../src/utils/sendEmail.js");
  assert.ok(LEAD_ALERT_TIMEOUT_MS <= 3000);
});

test("spam: short buyer messages with rates/size words aren't flagged", async () => {
  const { scoreSpam } = await import("../src/utils/spam.js");
  assert.equal(scoreSpam({ message: "Send rates for 22 OD size, need funding approval first" }).isSpam, false);
});
