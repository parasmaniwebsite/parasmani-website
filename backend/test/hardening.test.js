import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { startTestDb, stopTestDb, getApp, makeAdminToken } from "./helpers.js";

let app;
before(async () => { await startTestDb(); app = await getApp(); });
after(stopTestDb);

test("API hides x-powered-by and sends nosniff", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.headers["x-powered-by"], undefined);
  assert.equal(res.headers["x-content-type-options"], "nosniff");
});

test("GET /api/blog/categories/all works with real blogs", async () => {
  const { default: Category } = await import("../src/models/Category.js");
  const { default: Blog } = await import("../src/models/Blog.js");
  const cat = await Category.create({ name: "HVAC" });
  await Blog.create({
    title: "t", description: "d", content: "c", image: "https://x/y.png",
    slug: "t", category: cat._id,
  });
  const res = await request(app).get("/api/blog/categories/all");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.categories, ["HVAC"]);
});

test("bad ids return a generic 400, not Mongoose internals", async () => {
  // A malformed id makes Mongoose throw a CastError inside the controller.
  const token = await makeAdminToken();
  const res = await request(app)
    .delete("/api/blog/not-an-id")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 400);
  assert.equal(res.body.message, "Invalid request.");
});
