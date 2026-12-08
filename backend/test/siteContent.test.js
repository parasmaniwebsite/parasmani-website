import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { startTestDb, stopTestDb, getApp, clearDb } from "./helpers.js";

const PASSWORD = "Correct-Horse-9";
let app, auth, uploads, setContentUploader, Admin;
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

before(async () => {
  await startTestDb();
  app = await getApp();
  ({ setContentUploader } = await import("../src/utils/contentUpload.js"));
  ({ default: Admin } = await import("../src/models/admin.js"));
});
after(stopTestDb);
beforeEach(async () => {
  await clearDb();
  const admin = await Admin.create({
    email: `editor${Date.now()}@test.local`,
    password: await bcrypt.hash(PASSWORD, 4),
  });
  auth = { Authorization: `Bearer ${jwt.sign({ id: admin._id }, process.env.JWT_SECRET)}` };
  uploads = [];
  setContentUploader(async (file) => {
    uploads.push(file.originalname);
    return `https://ik.imagekit.io/test/site-content/${uploads.length}.webp`;
  });
});

/* Saves a batch: items = [{ index, fields }], images = { index: filename }. */
const save = (key, items, { password = PASSWORD, images = {} } = {}) => {
  let req = request(app).put(`/api/content/${key}`).set(auth);
  if (password !== null) req = req.field("password", password);
  req = req.field("items", JSON.stringify(items));
  for (const [index, name] of Object.entries(images)) {
    req = req.attach(`image-${index}`, PNG, { filename: name, contentType: "image/png" });
  }
  return req;
};
const history = (key) => request(app).get(`/api/content/${key}/history`).set(auth);
const restore = (id, password = PASSWORD) =>
  request(app).post(`/api/content/history/${id}/restore`).set(auth).send({ password });
const publicItems = async (key) => (await request(app).get(`/api/content/${key}`)).body.items;

test("unknown section is 404, public read of a known one is empty", async () => {
  assert.equal((await request(app).get("/api/content/logos")).status, 404);
  assert.deepEqual(await publicItems("packaging-sct"), []);
});

test("saving needs login", async () => {
  const res = await request(app).put("/api/content/packaging-sct").field("items", "[]");
  assert.equal(res.status, 401);
});

test("saving needs the admin's password; wrong or missing changes nothing", async () => {
  const items = [{ index: 0, fields: { label: "X" } }];
  const wrong = await save("packaging-sct", items, { password: "nope", images: { 0: "a.png" } });
  assert.equal(wrong.status, 403);
  assert.match(wrong.body.message, /password/i);
  assert.equal((await save("packaging-sct", items, { password: null })).status, 403);
  assert.deepEqual(await publicItems("packaging-sct"), []);
  assert.equal(uploads.length, 0); // nothing reached ImageKit
});

test("repeated wrong passwords are throttled", async () => {
  const items = [{ index: 0, fields: { label: "X" } }];
  for (let i = 0; i < 10; i += 1) await save("packaging-sct", items, { password: "bad" });
  assert.equal((await save("packaging-sct", items, { password: "bad" })).status, 429);
});

test("one save applies text and several images across items", async () => {
  const res = await save(
    "packaging-pancake",
    [
      { index: 1, fields: { label: "Two holograms", desc: "New text" } },
      { index: 3, fields: {} },
    ],
    { images: { 1: "one.webp", 3: "three.webp" } },
  );
  assert.equal(res.status, 200);
  assert.deepEqual(await publicItems("packaging-pancake"), [
    { index: 1, fields: { label: "Two holograms", desc: "New text", image: "https://ik.imagekit.io/test/site-content/1.webp" } },
    { index: 3, fields: { image: "https://ik.imagekit.io/test/site-content/2.webp" } },
  ]);
});

test("rejects bad batches before uploading anything", async () => {
  const bad = [
    [{ index: 3, fields: { label: "x" } }], // fittings has 3 items
    [{ index: -1, fields: { label: "x" } }],
    [{ index: 0, fields: { title: "x" } }],
    [{ index: 0, fields: { label: "x".repeat(61) } }],
    [{ index: 0, fields: { desc: "x".repeat(401) } }],
    [{ index: 0, fields: { label: 5 } }],
    [], // nothing to change
  ];
  for (const items of bad) {
    const res = await save("packaging-fittings", items, { images: { 0: "a.png" } });
    assert.equal(res.status, 400, JSON.stringify(items));
  }
  const notJson = await request(app).put("/api/content/packaging-sct").set(auth)
    .field("password", PASSWORD).field("items", "{oops");
  assert.equal(notJson.status, 400);
  const strayImage = await save("packaging-sct", [{ index: 0, fields: { label: "x" } }], { images: { 9: "a.png" } });
  assert.equal(strayImage.status, 400);
  assert.equal(uploads.length, 0);
});

test("certificate isAvailable is a real boolean", async () => {
  await save("certificates", [{ index: 4, fields: { isAvailable: true, title: "CE Mark" } }], { images: { 4: "ce.png" } });
  assert.equal((await publicItems("certificates"))[0].fields.isAvailable, true);
  assert.equal((await save("certificates", [{ index: 4, fields: { isAvailable: "maybe" } }])).status, 400);
});

test("every changed field is logged with before/after and admin email", async () => {
  await save("packaging-sct", [{ index: 0, fields: { label: "First" } }]);
  await save("packaging-sct", [{ index: 0, fields: { label: "Second", desc: "D" } }]);
  const res = await history("packaging-sct");
  assert.equal(res.status, 200);
  const [latestDesc, latestLabel, first] = res.body.changes;
  assert.equal(res.body.changes.length, 3);
  assert.equal(latestLabel.before, "First");
  assert.equal(latestLabel.after, "Second");
  assert.equal(latestDesc.before, null);
  assert.match(first.adminEmail, /@test\.local$/);
  assert.equal((await request(app).get("/api/content/packaging-sct/history")).status, 401);
});

test("undo needs the password and puts the earlier value back", async () => {
  await save("packaging-sct", [{ index: 2, fields: { label: "Old" } }]);
  await save("packaging-sct", [{ index: 2, fields: { label: "New" } }]);
  const change = (await history("packaging-sct")).body.changes[0]; // Old -> New
  assert.equal((await restore(change._id, "wrong")).status, 403);
  assert.equal((await publicItems("packaging-sct"))[0].fields.label, "New");
  assert.equal((await restore(change._id)).status, 200);
  assert.equal((await publicItems("packaging-sct"))[0].fields.label, "Old");
  assert.equal((await history("packaging-sct")).body.changes.length, 3);
});

test("undoing a change whose before was empty removes the override", async () => {
  await save("packaging-sct", [{ index: 1, fields: { label: "Only" } }]);
  await restore((await history("packaging-sct")).body.changes[0]._id);
  assert.deepEqual(await publicItems("packaging-sct"), []);
});

test("undo of unknown or malformed id", async () => {
  assert.equal((await restore("0123456789abcdef01234567")).status, 404);
  assert.equal((await restore("nope")).status, 400);
});

test("upload failure leaves content unchanged", async () => {
  setContentUploader(async () => { throw new Error("ImageKit down"); });
  const res = await save("packaging-sct", [{ index: 0, fields: { label: "X" } }], { images: { 0: "a.png" } });
  assert.equal(res.status, 502);
  assert.deepEqual(await publicItems("packaging-sct"), []);
});

test("the old one-item endpoint is gone", async () => {
  const res = await request(app).put("/api/content/packaging-sct/0").set(auth).field("label", "x");
  assert.equal(res.status, 404);
});
