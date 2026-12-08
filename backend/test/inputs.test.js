import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { startTestDb, stopTestDb, getApp, makeAdminToken } from "./helpers.js";

let app, token, auth;
before(async () => {
  await startTestDb();
  app = await getApp();
  token = await makeAdminToken();
  auth = { Authorization: `Bearer ${token}` };
});
after(stopTestDb);

const blogPost = () =>
  request(app).post("/api/blog").set(auth)
    .field("title", "T").field("description", "D").field("content", "C")
    .field("category", new mongoose.Types.ObjectId().toString());

test("upload rejects non-image types", async () => {
  const res = await blogPost().attach("image", Buffer.from("<html></html>"), { filename: "x.html", contentType: "text/html" });
  assert.equal(res.status, 400);
});

test("upload rejects files over 5 MB", async () => {
  const big = Buffer.alloc(6 * 1024 * 1024, 1);
  const res = await blogPost().attach("image", big, { filename: "big.png", contentType: "image/png" });
  assert.equal(res.status, 400);
});

const seedContact = async () => {
  const { default: Contact } = await import("../src/models/Contact.js");
  return Contact.create({ fullName: "A", contactNumber: "9876543210", message: "Need tubes" });
};

test("status must be one of the four values", async () => {
  const c = await seedContact();
  const res = await request(app).patch(`/api/contact/${c._id}/status`).set(auth).send({ status: "Hacked" });
  assert.equal(res.status, 400);
});

test("status on unknown id is 404", async () => {
  const res = await request(app).patch(`/api/contact/${new mongoose.Types.ObjectId()}/status`).set(auth).send({ status: "Contacted" });
  assert.equal(res.status, 404);
});

test("valid status update works", async () => {
  const c = await seedContact();
  const res = await request(app).patch(`/api/contact/${c._id}/status`).set(auth).send({ status: "Contacted" });
  assert.equal(res.status, 200);
  assert.equal(res.body.contact.status, "Contacted");
});

test("category name must be text", async () => {
  const res = await request(app).post("/api/category").set(auth).send({ name: { $ne: null } });
  assert.equal(res.status, 400);
});
