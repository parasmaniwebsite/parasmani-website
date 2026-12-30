/**
 * Prerender: writes a full HTML file for every public page, after `vite build`.
 *
 * Why: the site is a client-rendered SPA, so before this every URL served the
 * same near-empty index.html. Crawlers that don't run JavaScript (and Google's
 * first pass) saw no page text and the homepage's title on every URL.
 *
 * What it writes into dist/:
 *   index.html, about.html, blog/<slug>.html ...  one per public page, each with
 *     the page's own <title>, description, canonical, Open Graph tags,
 *     JSON-LD and full body HTML. vercel.json's `cleanUrls` serves
 *     about.html at /about.
 *   404.html        the Not Found page. Vercel serves it, with a 404 status,
 *                   for any URL that matches no file and no rewrite.
 *   app-shell.html  the untouched SPA shell. vercel.json rewrites /admin/*
 *                   and /blog/* to it, so admin screens and posts published
 *                   after the last deploy still load.
 *
 * Visitors' browsers do not hydrate this HTML. main.jsx renders the app from
 * scratch exactly as it did before prerendering existed, replacing this
 * markup. That keeps the live behaviour identical and rules out hydration
 * mismatches (localStorage, window size, admin overrides of site content).
 *
 * Blog posts come from the live API. If it can't be reached the posts are
 * skipped with a warning and the build carries on: /blog/* still works
 * through app-shell.html, just without prerendered HTML.
 *
 * Any other failure throws and fails the build on purpose. vercel.json no
 * longer sends every path to index.html, so a half-written dist/ would 404
 * real pages. A failed build leaves the previous deployment live instead.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { slimBlogList } from "../src/seo/blogList.js";
import { RELATED_GUIDE_SLUGS } from "../src/content/relatedGuides.js";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const SSR_ENTRY = path.join(ROOT, "dist-ssr", "entry-server.js");
const API_URL = "https://api.parasmanicopper.com/api/blog";
const BLOG_TIMEOUT_MS = 20000;

// Slugs become file names, so only allow plain URL-safe characters.
const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/i;

const fail = (message) => {
  throw new Error(`[prerender] ${message}`);
};

const escapeJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

/* Hoistable tags React writes into <head>: <title>, <meta>, and
   <link rel="canonical">. renderToString leaves them inline at the point the
   component rendered them, so they are lifted out of the body here. */
const HEAD_TAG = /<title>[\s\S]*?<\/title>|<meta\b[^>]*\/?>|<link\b[^>]*rel="canonical"[^>]*\/?>/g;

const splitHead = (html) => {
  const head = html.match(HEAD_TAG) || [];
  const body = html.replace(HEAD_TAG, "");
  return { head, body };
};

// Marks each lifted tag so main.jsx can remove it before React adds its own.
const markPrerendered = (tag) => tag.replace(/^<(\w+)/, "<$1 data-prerender");

const countH1 = (html) => (html.match(/<h1[\s>]/g) || []).length;

const loadTemplate = () => {
  const file = path.join(DIST, "index.html");
  if (!fs.existsSync(file)) fail("dist/index.html missing; run vite build first");
  const html = fs.readFileSync(file, "utf8");
  if (!html.includes('<div id="root"></div>')) fail("template has no empty #root");
  if (!/<title>[\s\S]*?<\/title>/.test(html)) fail("template has no <title>");
  return html;
};

/* The SSR build names asset files on its own. Content hashes agree with the
   client build, but where two source images are byte-identical the client
   build writes one file under one name and the SSR build may pick the other
   name, so the prerendered <img> would point at a file that doesn't exist.
   Every /assets/ URL is therefore matched, by hash and extension, to a file
   the client build actually wrote. No match fails the build. */
let assetsByHash;
const HASHED_NAME = /([A-Za-z0-9_-]{8})\.(\w+)$/;

const fixAssetUrls = (route, html) => {
  if (!assetsByHash) {
    assetsByHash = new Map();
    for (const file of fs.readdirSync(path.join(DIST, "assets"))) {
      const m = file.match(HASHED_NAME);
      if (m) assetsByHash.set(`${m[1]}.${m[2]}`, file);
    }
  }
  return html.replace(/\/assets\/([^"'()\s&]+)/g, (url, name) => {
    if (fs.existsSync(path.join(DIST, "assets", name))) return url;
    const m = name.match(HASHED_NAME);
    const match = m && assetsByHash.get(`${m[1]}.${m[2]}`);
    if (!match) fail(`${route}: references /assets/${name}, which the client build did not write`);
    return `/assets/${match}`;
  });
};

/* Preload tags for the page's own code and the files that code imports, so the
   browser fetches them alongside the main script instead of after it. */
let manifest;
let pageFor;

const preloadTags = (route) => {
  const { file } = pageFor(route);
  if (!manifest[file]) fail(`${route}: ${file} is not in the build manifest; check src/pages.jsx`);
  const files = new Set();
  const add = (key) => {
    const chunk = manifest[key];
    // The entry is already a <script> on every page.
    if (chunk.isEntry || files.has(chunk.file)) return;
    files.add(chunk.file);
    (chunk.imports ?? []).forEach(add);
  };
  add(file);
  return [...files].map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`);
};

/* Builds one page from the template. The template's own <title> and its
   data-default description are replaced, since every page brings its own. */
const buildPage = (route, template, rendered, data) => {
  const { head, body } = splitHead(fixAssetUrls(route, rendered));
  const title = head.find((t) => t.startsWith("<title"));
  if (!title) fail(`${route}: no <title> rendered`);
  const rest = head.filter((t) => t !== title);

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, markPrerendered(title))
    .replace(/<meta\s+data-default\s+name="description"[\s\S]*?\/>\s*/, "")
    .replace("</head>", `${[...preloadTags(route), ...rest.map(markPrerendered)].join("\n    ")}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);

  if (data) {
    html = html.replace(
      "</body>",
      () =>
        `<script id="__prerender_data" type="application/json">${escapeJson(data)}</script>\n  </body>`,
    );
  }
  return { html, title, head, body };
};

const fileFor = (route) => {
  if (route === "/") return path.join(DIST, "index.html");
  return path.join(DIST, `${route.slice(1)}.html`);
};

const writePage = (route, html) => {
  const file = fileFor(route);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html, "utf8");
};

const fetchBlogs = async () => {
  try {
    const res = await fetch(API_URL, { signal: AbortSignal.timeout(BLOG_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success || !Array.isArray(json.blogs)) throw new Error("unexpected response");
    return json.blogs;
  } catch (err) {
    console.warn(`[prerender] WARNING: blog API unreachable (${err.message}); blog pages not prerendered.`);
    return null;
  }
};

const main = async () => {
  const template = loadTemplate();
  if (!fs.existsSync(SSR_ENTRY)) fail("dist-ssr/entry-server.js missing; run the SSR build first");
  const ssr = await import(pathToFileURL(SSR_ENTRY).href);
  const { render, pageMeta } = ssr;
  await ssr.preloadAllPages();
  pageFor = ssr.pageFor;
  const manifestDir = path.join(DIST, ".vite");
  manifest = JSON.parse(fs.readFileSync(path.join(manifestDir, "manifest.json"), "utf8"));
  fs.rmSync(manifestDir, { recursive: true });

  // Untouched shell first, before index.html is overwritten with the homepage.
  fs.writeFileSync(path.join(DIST, "app-shell.html"), template, "utf8");

  const problems = [];
  const check = (route, page, { expectCanonical = true } = {}) => {
    if (!page.title) fail(`${route}: no <title> rendered`);
    if (expectCanonical && !page.head.some((t) => t.includes('rel="canonical"')))
      fail(`${route}: no canonical link rendered`);
    if (page.body.length < 2000) fail(`${route}: body suspiciously small (${page.body.length} chars)`);
    const h1 = countH1(page.body);
    if (h1 !== 1) problems.push(`${route}: ${h1} <h1> elements`);
  };

  const blogs = await fetchBlogs();
  // Post cards for the homepage and under each post, so they link the posts.
  const blogList = blogs ? slimBlogList(blogs) : null;
  if (blogs) {
    const dead = RELATED_GUIDE_SLUGS.filter((slug) => !blogs.some((b) => b.slug === slug));
    if (dead.length)
      console.warn(`[prerender] WARNING: content/relatedGuides.js links to missing posts:\n  ${dead.join("\n  ")}`);
  }

  // Every route in pageMeta except the noindex admin screens.
  const routes = Object.keys(pageMeta).filter((r) => !pageMeta[r].noindex);
  for (const route of routes) {
    const data = route === "/" && blogList ? { blogList } : undefined;
    const page = buildPage(route, template, render(route, data), data);
    check(route, page);
    writePage(route, page.html);
  }
  console.log(`[prerender] ${routes.length} pages written.`);

  if (blogs) {
    // The /blogs list page again, this time with the posts in it.
    const listData = { blogs };
    const list = buildPage("/blogs", template, render("/blogs", listData), listData);
    check("/blogs", list);
    writePage("/blogs", list.html);

    let count = 0;
    for (const blog of blogs) {
      if (!blog.slug || !SAFE_SLUG.test(blog.slug)) {
        console.warn(`[prerender] WARNING: skipping blog with unusable slug: ${blog.slug}`);
        continue;
      }
      const route = `/blog/${blog.slug}`;
      const data = { blog, blogList };
      const page = buildPage(route, template, render(route, data), data);
      check(route, page);
      writePage(route, page.html);
      count += 1;
    }
    console.log(`[prerender] ${count} blog posts written.`);
  }

  // Any path no route matches renders NotFound; "/404" is just such a path.
  const notFound = buildPage("/404", template, render("/404"));
  check("/404", notFound, { expectCanonical: false });
  fs.writeFileSync(path.join(DIST, "404.html"), notFound.html, "utf8");
  console.log("[prerender] 404.html and app-shell.html written.");

  if (problems.length) {
    console.warn(`[prerender] WARNING: pages without exactly one <h1>:\n  ${problems.join("\n  ")}`);
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
