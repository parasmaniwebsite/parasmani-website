import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { startTestDb, stopTestDb, getApp, clearDb, makeAdminToken } from "./helpers.js";

let app, Contact, auth;
before(async () => {
  await startTestDb();
  app = await getApp();
  ({ default: Contact } = await import("../src/models/Contact.js"));
});
after(stopTestDb);
beforeEach(async () => {
  await clearDb();
  auth = { Authorization: `Bearer ${await makeAdminToken()}` };
});

const seed = (overrides = {}) =>
  Contact.create({ fullName: "Lead", contactNumber: "9000000000", message: "Need copper tube", ...overrides });

const list = (query = "") => request(app).get(`/api/contact${query}`).set(auth);

test("requires login", async () => {
  const res = await request(app).get("/api/contact");
  assert.equal(res.status, 401);
});

test("pages results, newest first, with totals", async () => {
  for (let i = 0; i < 60; i += 1) await seed({ fullName: `Lead ${i}` });
  const res = await list("?page=1&limit=50");
  assert.equal(res.status, 200);
  assert.equal(res.body.contacts.length, 50);
  assert.equal(res.body.total, 60);
  assert.equal(res.body.pages, 2);
  assert.equal(res.body.contacts[0].fullName, "Lead 59");
  const p2 = await list("?page=2&limit=50");
  assert.equal(p2.body.contacts.length, 10);
});

test("search matches phone, email, company and message", async () => {
  await seed({ contactNumber: "9811122233" });
  await seed({ email: "buyer@acme.com" });
  await seed({ company: "Blue Star" });
  await seed({ message: "Medical gas pipeline for hospital" });
  for (const q of ["98111", "acme", "blue star", "HOSPITAL"]) {
    const res = await list(`?q=${encodeURIComponent(q)}`);
    assert.equal(res.body.total, 1, q);
  }
});

test("regex characters in search don't break it", async () => {
  await seed();
  const res = await list(`?q=${encodeURIComponent("(.*[")}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.total, 0);
});

test("spam is only in the spam tab; legacy leads without the flag show in All", async () => {
  await seed({ isSpam: true, spamReason: "Matched: seo" });
  await Contact.collection.insertOne({ fullName: "Old", contactNumber: "1", message: "m", status: "New", createdAt: new Date() });
  await seed({ status: "Contacted" });

  const all = await list();
  assert.equal(all.body.total, 2);
  const spam = await list("?tab=spam");
  assert.equal(spam.body.total, 1);
  assert.deepEqual(all.body.counts, { all: 2, New: 1, Contacted: 1, Converted: 0, Closed: 0, spam: 1, due: 0, trash: 0 });
});

test("filters by status, source and date", async () => {
  await seed({ status: "Converted" });
  await seed({ source: "Project Estimator" });
  const old = await seed();
  await Contact.collection.updateOne({ _id: old._id }, { $set: { createdAt: new Date("2025-01-01") } });

  assert.equal((await list("?status=Converted")).body.total, 1);
  assert.equal((await list("?source=Project%20Estimator")).body.total, 1);
  assert.equal((await list("?from=2026-01-01")).body.total, 2);
  assert.equal((await list("?to=2025-01-31")).body.total, 1);
});

test("limit is capped at 5000", async () => {
  await seed();
  const res = await list("?limit=999999");
  assert.equal(res.status, 200);
  assert.equal(res.body.limit, 5000);
});

test("mark and unmark spam", async () => {
  const c = await seed();
  const on = await request(app).patch(`/api/contact/${c._id}/spam`).set(auth).send({ isSpam: true });
  assert.equal(on.status, 200);
  assert.equal(on.body.contact.isSpam, true);
  const off = await request(app).patch(`/api/contact/${c._id}/spam`).set(auth).send({ isSpam: false });
  assert.equal(off.body.contact.isSpam, false);
  const bad = await request(app).patch(`/api/contact/${c._id}/spam`).set(auth).send({ isSpam: "yes" });
  assert.equal(bad.status, 400);
  const missing = await request(app).patch(`/api/contact/${new mongoose.Types.ObjectId()}/spam`).set(auth).send({ isSpam: true });
  assert.equal(missing.status, 404);
});
