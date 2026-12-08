import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreSpam } from "../src/utils/spam.js";

test("marketing agency pitch is spam", () => {
  const r = scoreSpam({ fullName: "Riya", message: "We offer SEO and digital marketing services to grow your business" });
  assert.equal(r.isSpam, true);
  assert.match(r.reason, /seo|digital marketing/i);
});

test("finance / loan pitch is spam", () => {
  assert.equal(scoreSpam({ message: "Get business loan and funding at low interest" }).isSpam, true);
});

test("message with 3+ links is spam", () => {
  const r = scoreSpam({ message: "see http://a.com http://b.com https://c.com" });
  assert.equal(r.isSpam, true);
  assert.match(r.reason, /link/i);
});

test("brass scrap supplier is spam", () => {
  assert.equal(scoreSpam({ message: "We are brass scrap suppliers, contact us" }).isSpam, true);
});

test("genuine copper enquiries are not spam", () => {
  for (const message of [
    "Need 500 m of 12.7mm ACR copper tube for Mumbai project",
    "Please share price for copper pipe 3/8 inch and 5/8 inch, 20 coils",
    "We are HVAC contractors, need copper tubes and insulation for a hospital project",
    "Quotation required for medical gas copper pipes",
  ]) {
    const r = scoreSpam({ fullName: "Amit", message });
    assert.equal(r.isSpam, false, message);
    assert.equal(r.reason, null);
  }
});

test("missing fields don't crash", () => {
  assert.equal(scoreSpam({}).isSpam, false);
});
