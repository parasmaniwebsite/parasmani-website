import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { startTestDb, stopTestDb, getApp, clearDb, makeAdminToken } from "./helpers.js";

let app, auth, uploads, setContentUploader;
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

before(async () => {
  await startTestDb();
  app = await getApp();
  ({ setContentUploader } = await import("../src/utils/contentUpload.js"));
});
after(stopTestDb);
beforeEach(async () => {
  await clearDb();
  auth = { Authorization: `Bearer ${await makeAdminToken()}` };
  uploads = [];
  setContentUploader(async (file) => {
    uploads.push(file.originalname);
    return `https://ik.imagekit.io/test/site-content/${uploads.length}.webp`;
  });
});

const put = (path) => request(app).put(`/api/content/${path}`).set(auth);

test("unknown section is 404, public read of a known one is empty", async () => {
  assert.equal((await request(app).get("/api/content/logos")).status, 404);
  const res = await request(app).get("/api/content/packaging-sct");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items, []);
});

test("editing needs login", async () => {
  const res = await request(app).put("/api/content/packaging-sct/0").field("label", "x");
  assert.equal(res.status, 401);
});

test("saves text overrides per item and returns them publicly", async () => {
  const res = await put("packaging-pancake/1").field("label", "Two holograms").field("desc", "New text");
  assert.equal(res.status, 200);
  const pub = await request(app).get("/api/content/packaging-pancake");
  assert.deepEqual(pub.body.items, [{ index: 1, fields: { label: "Two holograms", desc: "New text" } }]);
});

test("image upload is stored as a URL", async () => {
  const res = await put("certificates/3").attach("image", PNG, { filename: "iso.png", contentType: "image/png" });
  assert.equal(res.status, 200);
  const pub = await request(app).get("/api/content/certificates");
  assert.equal(pub.body.items[0].fields.image, "https://ik.imagekit.io/test/site-content/1.webp");
});

test("rejects out-of-range index, unknown fields and over-long text", async () => {
  assert.equal((await put("packaging-fittings/3").field("label", "x")).status, 400);
  assert.equal((await put("packaging-sct/-1").field("label", "x")).status, 400);
  assert.equal((await put("packaging-sct/0").field("title", "x")).status, 400);
  assert.equal((await put("packaging-sct/0").field("label", "x".repeat(61))).status, 400);
  assert.equal((await put("packaging-sct/0").field("desc", "x".repeat(401))).status, 400);
  assert.equal((await put("packaging-sct/0")).status, 400); // nothing to change
});

test("certificate isAvailable is a real boolean", async () => {
  await put("certificates/4").field("isAvailable", "true").field("title", "CE Mark");
  const pub = await request(app).get("/api/content/certificates");
  assert.equal(pub.body.items[0].fields.isAvailable, true);
  assert.equal((await put("certificates/4").field("isAvailable", "maybe")).status, 400);
});

test("every changed field is logged with before/after and admin email", async () => {
  await put("packaging-sct/0").field("label", "First");
  await put("packaging-sct/0").field("label", "Second").field("desc", "D");
  const res = await request(app).get("/api/content/packaging-sct/history").set(auth);
  assert.equal(res.status, 200);
  const [latestDesc, latestLabel, first] = res.body.changes;
  assert.equal(res.body.changes.length, 3);
  assert.equal(latestLabel.field, "label");
  assert.equal(latestLabel.before, "First");
  assert.equal(latestLabel.after, "Second");
  assert.equal(latestDesc.before, null);
  assert.equal(first.before, null);
  assert.match(first.adminEmail, /@test\.local$/);
  assert.equal((await request(app).get("/api/content/packaging-sct/history")).status, 401);
});

test("restore puts the earlier value back and logs it", async () => {
  await put("packaging-sct/2").field("label", "Old");
  await put("packaging-sct/2").field("label", "New");
  const hist = await request(app).get("/api/content/packaging-sct/history").set(auth);
  const change = hist.body.changes[0]; // Old -> New
  const res = await request(app).post(`/api/content/history/${change._id}/restore`).set(auth);
  assert.equal(res.status, 200);
  const pub = await request(app).get("/api/content/packaging-sct");
  assert.equal(pub.body.items[0].fields.label, "Old");
  const after = await request(app).get("/api/content/packaging-sct/history").set(auth);
  assert.equal(after.body.changes.length, 3);
});

test("restoring a change whose before was empty removes the override", async () => {
  await put("packaging-sct/1").field("label", "Only");
  const hist = await request(app).get("/api/content/packaging-sct/history").set(auth);
  await request(app).post(`/api/content/history/${hist.body.changes[0]._id}/restore`).set(auth);
  const pub = await request(app).get("/api/content/packaging-sct");
  assert.deepEqual(pub.body.items, []);
});

test("restore of unknown or malformed id", async () => {
  const missing = await request(app).post("/api/content/history/0123456789abcdef01234567/restore").set(auth);
  assert.equal(missing.status, 404);
  const bad = await request(app).post("/api/content/history/nope/restore").set(auth);
  assert.equal(bad.status, 400);
});

test("upload failure leaves content unchanged", async () => {
  setContentUploader(async () => { throw new Error("ImageKit down"); });
  const res = await put("packaging-sct/0").field("label", "X").attach("image", PNG, { filename: "a.png", contentType: "image/png" });
  assert.equal(res.status, 502);
  const pub = await request(app).get("/api/content/packaging-sct");
  assert.deepEqual(pub.body.items, []);
});
