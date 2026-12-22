import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { startTestDb, stopTestDb, getApp, clearDb, makeAdminToken } from "./helpers.js";

let app, Contact, Blog, Category, PushSubscription, auth;
before(async () => {
  await startTestDb();
  app = await getApp();
  ({ default: Contact } = await import("../src/models/Contact.js"));
  ({ default: Blog } = await import("../src/models/Blog.js"));
  ({ default: Category } = await import("../src/models/Category.js"));
  ({ default: PushSubscription } = await import("../src/models/PushSubscription.js"));
});
after(stopTestDb);
beforeEach(async () => {
  await clearDb();
  auth = { Authorization: `Bearer ${await makeAdminToken()}` };
});

const seed = (o = {}) => Contact.create({ fullName: "Lead", contactNumber: "9000000000", message: "Need tube", ...o });
const ist = (days) => new Date(Date.now() + 5.5 * 3600e3 + days * 86400e3).toISOString().slice(0, 10);

test("new admin routes need login", async () => {
  const id = new mongoose.Types.ObjectId();
  const calls = [
    request(app).get(`/api/contact/${id}`), request(app).post(`/api/contact/${id}/notes`),
    request(app).patch(`/api/contact/${id}/follow-up`), request(app).patch(`/api/contact/${id}/restore`),
    request(app).get("/api/blog/trash/all"), request(app).patch(`/api/blog/${id}/restore`),
    request(app).get("/api/push/key"), request(app).post("/api/push/subscribe"),
    request(app).post("/api/push/unsubscribe"), request(app).post("/api/push/test"),
  ];
  for (const res of await Promise.all(calls)) assert.equal(res.status, 401);
});

test("enquiry without email keeps the page it came from", async () => {
  const res = await request(app).post("/api/contact").send({
    fullName: "Amit", contactNumber: "9876543210", message: "Need copper tube", page: "/medical-gas", referrer: "google.com",
  });
  assert.equal(res.status, 201);
  const doc = await Contact.findOne().lean();
  assert.equal(doc.page, "/medical-gas");
  assert.equal(doc.referrer, "google.com");
});

test("the public form cannot set notes, follow-up or trash", async () => {
  await request(app).post("/api/contact").send({
    fullName: "Amit", contactNumber: "9876543210", message: "Need copper tube",
    notes: [{ text: "x" }], followUpAt: "2020-01-01", deletedAt: "2020-01-01",
  });
  const doc = await Contact.findOne().lean();
  assert.deepEqual(doc.notes, []);
  assert.equal(doc.followUpAt, null);
  assert.equal(doc.deletedAt, null);
});

test("delete moves to trash, restore brings it back", async () => {
  const lead = await seed();
  await request(app).delete(`/api/contact/${lead._id}`).set(auth).expect(200);
  let res = await request(app).get("/api/contact").set(auth);
  assert.equal(res.body.total, 0);
  assert.equal(res.body.counts.all, 0);
  assert.equal(res.body.counts.trash, 1);
  res = await request(app).get("/api/contact?tab=trash").set(auth);
  assert.equal(res.body.total, 1);
  await request(app).patch(`/api/contact/${lead._id}/restore`).set(auth).expect(200);
  res = await request(app).get("/api/contact").set(auth);
  assert.equal(res.body.total, 1);
});

test("leads saved before these fields existed still show", async () => {
  await Contact.collection.insertOne({ fullName: "Old", contactNumber: "1", message: "m", createdAt: new Date() });
  const res = await request(app).get("/api/contact").set(auth);
  assert.equal(res.body.total, 1);
  assert.equal(res.body.counts.trash, 0);
  assert.equal(res.body.counts.due, 0);
});

test("notes are saved with who wrote them; empty is rejected", async () => {
  const lead = await seed();
  const res = await request(app).post(`/api/contact/${lead._id}/notes`).set(auth).send({ text: " Call Monday " });
  assert.equal(res.status, 201);
  assert.equal(res.body.contact.notes[0].text, "Call Monday");
  assert.match(res.body.contact.notes[0].by, /@test\.local$/);
  await request(app).post(`/api/contact/${lead._id}/notes`).set(auth).send({ text: " " }).expect(400);
});

test("due tab: today and overdue, not tomorrow, closed or spam", async () => {
  const mk = async (name, day, extra) => {
    const l = await seed({ fullName: name, ...extra });
    await request(app).patch(`/api/contact/${l._id}/follow-up`).set(auth).send({ date: ist(day) }).expect(200);
    return l;
  };
  await mk("today", 0); await mk("late", -3); await mk("tomorrow", 1);
  await mk("closed", 0, { status: "Closed" }); await mk("spam", 0, { isSpam: true });
  const res = await request(app).get("/api/contact?tab=due").set(auth);
  assert.deepEqual(res.body.contacts.map((c) => c.fullName).sort(), ["late", "today"]);
  assert.equal(res.body.counts.due, 2);
});

test("follow-up can be cleared; bad dates are rejected", async () => {
  const lead = await seed({ followUpAt: new Date() });
  await request(app).patch(`/api/contact/${lead._id}/follow-up`).set(auth).send({ date: "soon" }).expect(400);
  await request(app).patch(`/api/contact/${lead._id}/follow-up`).set(auth).send({}).expect(400);
  await request(app).patch(`/api/contact/${lead._id}/follow-up`).set(auth).send({ date: null }).expect(200);
  assert.equal((await Contact.findById(lead._id)).followUpAt, null);
});

test("blog: card view has no full text; trash hides and restores", async () => {
  const category = await Category.create({ name: "Guides" });
  const blog = await Blog.create({ title: "T", description: "D", category: category._id, content: "LONG", image: "i", slug: "t" });
  const card = await request(app).get("/api/blog?view=card");
  assert.equal(card.body.blogs[0].content, undefined);
  assert.equal(card.body.blogs[0].category.name, "Guides");
  assert.equal((await request(app).get("/api/blog")).body.blogs[0].content, "LONG");

  await request(app).delete(`/api/blog/${blog._id}`).set(auth).expect(200);
  assert.equal((await request(app).get("/api/blog")).body.blogs.length, 0);
  await request(app).get("/api/blog/t").expect(404);
  await request(app).get(`/api/blog/${blog._id}`).expect(404);
  assert.equal((await request(app).get("/api/blog/trash/all").set(auth)).body.blogs.length, 1);
  await request(app).patch(`/api/blog/${blog._id}/restore`).set(auth).expect(200);
  await request(app).get("/api/blog/t").expect(200);
});

test("push: only real push services, saved once per device, removable", async () => {
  const keys = { p256dh: "BPk_aaaaaaaaaaaaaaaaaaa", auth: "aaaaaaaaaaaaaaaaaaaa" };
  const post = (endpoint) => request(app).post("/api/push/subscribe").set(auth).send({ endpoint, keys });
  for (const bad of ["http://web.push.apple.com/x", "https://localhost/x", "https://web.push.apple.com.evil.test/x", "https://web.push.apple.com:8443/x", 5]) {
    assert.equal((await post(bad)).status, 400);
  }
  const good = "https://web.push.apple.com/abc";
  await post(good).expect(201);
  await post(good).expect(201);
  assert.equal(await PushSubscription.countDocuments(), 1);
  await request(app).post("/api/push/unsubscribe").set(auth).send({ endpoint: good }).expect(200);
  assert.equal(await PushSubscription.countDocuments(), 0);
});

test("reminder job needs its secret and counts due follow-ups", async () => {
  await seed({ followUpAt: new Date(Date.now() - 1000) });
  await request(app).get("/api/push/reminders").expect(401);
  await request(app).get("/api/push/reminders").set({ Authorization: "Bearer undefined" }).expect(401);
  const res = await request(app).get("/api/push/reminders").set({ Authorization: "Bearer test-cron" });
  assert.equal(res.status, 200);
  assert.equal(res.body.due, 1);
});
