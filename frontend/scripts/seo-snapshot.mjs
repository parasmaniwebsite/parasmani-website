/**
 * Saves what search engines see on every public page, and compares two saves.
 * Read-only: it only fetches pages, or reads a finished build.
 *
 *   node scripts/seo-snapshot.mjs save <out.json> [https://site | dist]
 *   node scripts/seo-snapshot.mjs compare <before.json> <after.json>
 *
 * Page list: the live sitemap for a URL, dist/sitemap.xml for a build.
 * `compare` exits 1 when a page is missing or its title, description,
 * canonical, robots, H1, structured data types or text changed, so an
 * intended change has to be read and accepted rather than slipping through.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const LIVE = "https://www.parasmanicopper.com";

const clean = (s) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
const metaTag = (html, name) =>
  attr((html.match(/<meta\b[^>]*>/g) || []).find((t) => attr(t, "name") === name && !/data-default/.test(t)) || "", "content");

const schemaTypes = (html) => {
  const types = new Set();
  for (const [, json] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(json);
      for (const node of data["@graph"] ?? [data]) types.add([node["@type"]].flat().join("+"));
    } catch {
      types.add("INVALID JSON");
    }
  }
  return [...types].sort();
};

const read = (html, status) => {
  const body = html.slice(html.indexOf("<body")).replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, " ");
  return {
    status,
    title: clean(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? ""),
    description: metaTag(html, "description"),
    canonical: attr((html.match(/<link\b[^>]*>/g) || []).find((t) => attr(t, "rel") === "canonical") || "", "href"),
    robots: metaTag(html, "robots"),
    h1: [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => clean(m[1])),
    schema: schemaTypes(html),
    links: new Set([...body.matchAll(/<a\b[^>]*href="(\/[^"#?]*)/g)].map((m) => m[1])).size,
    text: clean(body),
  };
};

const save = async (out, source = LIVE) => {
  const remote = /^https?:/.test(source);
  const base = source.replace(/\/$/, "");
  const load = async (route) => {
    if (remote) {
      const res = await fetch(base + route);
      return { html: await res.text(), status: res.status };
    }
    const file = path.join(source, route === "/" ? "index.html" : route.endsWith(".xml") ? route : `${route}.html`);
    return fs.existsSync(file) ? { html: fs.readFileSync(file, "utf8"), status: 200 } : { html: "", status: 404 };
  };
  const sitemap = (await load("/sitemap.xml")).html;
  const routes = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname).sort();
  if (!routes.length) throw new Error(`No pages found in the sitemap of ${source}`);
  const pages = {};
  for (const route of routes) {
    const { html, status } = await load(route);
    pages[route] = read(html, status);
  }
  fs.writeFileSync(out, JSON.stringify({ source, savedAt: new Date().toISOString(), pages }, null, 1));
  const bad = routes.filter((r) => pages[r].status !== 200);
  console.log(`${routes.length} pages saved to ${out}. Not OK: ${bad.length ? bad.join(", ") : "none"}`);
};

const compare = (beforeFile, afterFile) => {
  const before = JSON.parse(fs.readFileSync(beforeFile, "utf8")).pages;
  const after = JSON.parse(fs.readFileSync(afterFile, "utf8")).pages;
  let problems = 0;
  for (const route of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = before[route];
    const b = after[route];
    const notes = [];
    if (!a) notes.push("new page");
    else if (!b) notes.push("MISSING");
    else
      for (const key of Object.keys(a)) {
        if (JSON.stringify(a[key]) === JSON.stringify(b[key])) continue;
        if (key === "text") {
          let i = 0;
          while (a.text[i] === b.text[i]) i++;
          const near = (t) => t.slice(Math.max(0, i - 30), i + 90);
          notes.push(`text: "${near(a.text)}" -> "${near(b.text)}"`);
        } else notes.push(`${key}: ${JSON.stringify(a[key])} -> ${JSON.stringify(b[key])}`);
      }
    if (notes.length) {
      problems++;
      console.log(`${route}\n  ${notes.join("\n  ")}`);
    }
  }
  console.log(problems ? `${problems} page(s) differ.` : "No differences.");
  process.exitCode = problems ? 1 : 0;
};

const [command, ...args] = process.argv.slice(2);
if (command === "save" && args[0]) await save(...args);
else if (command === "compare" && args.length === 2) compare(...args);
else {
  console.error("Usage: seo-snapshot.mjs save <out.json> [url|dist]  |  compare <before.json> <after.json>");
  process.exitCode = 2;
}
