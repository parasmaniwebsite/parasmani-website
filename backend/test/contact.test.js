import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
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

test("honeypot filled: looks successful, saves nothing", async () => {
  const res = await request(app).post("/api/contact").send({ ...real, website: "http://spam.biz" });
  assert.equal(res.status, 201);
  assert.equal(await Contact.countDocuments(), 0);
});

test("spam message is saved and tagged", async () => {
  const res = await request(app).post("/api/contact").send({ ...real, message: "We provide SEO and digital marketing services" });
  assert.equal(res.status, 201);
  const doc = await Contact.findOne();
  assert.equal(doc.isSpam, true);
  assert.ok(doc.spamReason);
});

test("real enquiry saved with country code, not spam", async () => {
  const res = await request(app).post("/api/contact").send(real);
  assert.equal(res.status, 201);
  const doc = await Contact.findOne();
  assert.equal(doc.isSpam, false);
  assert.equal(doc.countryCode, "91");
});

test("response does not echo the stored document", async () => {
  const res = await request(app).post("/api/contact").send(real);
  assert.equal(res.body.contact, undefined);
});

test("overlong message is rejected", async () => {
  const res = await request(app).post("/api/contact").send({ ...real, message: "a".repeat(5001) });
  assert.equal(res.status, 400);
  assert.equal(await Contact.countDocuments(), 0);
});

test("non-text fields are rejected", async () => {
  const res = await request(app).post("/api/contact").send({ ...real, fullName: { $gt: "" } });
  assert.equal(res.status, 400);
});

test("6th enquiry from one IP within an hour is limited", async () => {
  let last;
  for (let i = 0; i < 6; i += 1) last = await request(app).post("/api/contact").send(real);
  assert.equal(last.status, 429);
  assert.equal(await Contact.countDocuments(), 5);
});

test("enquiry still saves when alerts are configured but mail can't send", async () => {
  process.env.LEAD_ALERT_EMAILS = "sales@test.local";
  try {
    const res = await request(app).post("/api/contact").send(real);
    assert.equal(res.status, 201);
    assert.equal(await Contact.countDocuments(), 1);
  } finally {
    process.env.LEAD_ALERT_EMAILS = "";
  }
});
