import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, whatsappLink, buildLeadAlert } from "../src/utils/leadFormat.js";

test("escapeHtml escapes markup", () => {
  assert.equal(escapeHtml("<b>&\"'"), "&lt;b&gt;&amp;&quot;&#39;");
  assert.equal(escapeHtml(undefined), "");
});

test("whatsappLink normalises numbers", () => {
  assert.equal(whatsappLink("91", "098765-43210"), "https://wa.me/919876543210");
  assert.equal(whatsappLink("91", "919876543210"), "https://wa.me/919876543210");
  assert.equal(whatsappLink(undefined, "98765 43210"), "https://wa.me/919876543210");
  assert.equal(whatsappLink("971", "50 123 4567"), "https://wa.me/971501234567");
  assert.equal(whatsappLink("91", ""), null);
});

test("lead alert escapes customer text and links WhatsApp", () => {
  const alert = buildLeadAlert({
    fullName: "<script>alert(1)</script>",
    countryCode: "91",
    contactNumber: "9876543210",
    email: "a@b.com",
    message: "Need <b>copper</b>",
    source: "Enquiry Form",
    createdAt: new Date("2026-12-08T10:00:00Z"),
  });
  assert.equal(alert.html.includes("<script>"), false);
  assert.ok(alert.html.includes("&lt;script&gt;"));
  assert.ok(alert.html.includes("https://wa.me/919876543210"));
  assert.ok(alert.text.includes("Need <b>copper</b>"));
  assert.match(alert.subject, /New enquiry/);
});

test("estimator lead includes estimate summary", () => {
  const alert = buildLeadAlert({
    fullName: "B", contactNumber: "9000000000", message: "Estimate",
    source: "Project Estimator",
    estimate: { systemLabel: "VRF", city: "Mumbai", meters: 1200, weight: "850 kg" },
  });
  assert.ok(alert.html.includes("Mumbai"));
  assert.ok(alert.html.includes("1200"));
});
