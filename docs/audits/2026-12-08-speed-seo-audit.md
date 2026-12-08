# Speed + SEO Audit — Parasmani Website (read-only)

**Date:** 2026-12-08 · **Method:** repo scan of `frontend/` + GET requests to www.parasmanicopper.com. Nothing changed.

## Ranked issues

| # | Issue | Where | Impact | Fix | Risk |
|---|---|---|---|---|---|
| 1 | **Huge images** — 396 images, 448 MB total; 188 > 200 KB, 117 > 1 MB; almost all PNG. Homepage imports ~20 MB across 57 images; live `precision-engineering-*.png` = 5.5 MB | `src/assets/**` | Slow on Indian 4G, visitors leave, Google speed score (LCP) fails → ranking drag | WebP/AVIF at display size (~1600px, < 200 KB) | Safe |
| 2 | **Every URL serves same empty HTML before JS** — no per-page title/description/H1/canonical in raw HTML | `index.html`, `vercel.json` rewrite, `PageMeta.jsx` | Google renders late; Bing, ChatGPT/Perplexity, WhatsApp/LinkedIn previews see one blank page for all 47 URLs | Prerender all routes at build | Needs care |
| 3 | **No browser caching** — hashed assets `max-age=0` | `vercel.json` | Repeat visits re-download | `/assets/(.*)` → `max-age=31536000, immutable` | Safe |
| 4 | **One 1.5 MB JS bundle** (449 KB brotli) — all 30+ pages incl. admin eager; `jspdf`, `html2canvas`, `framer-motion` load for everyone | `src/App.jsx` | Slow first load / taps (INP) | `React.lazy` per route; `import("jspdf")` on click | Safe |
| 5 | **Soft 404s** — unknown URLs return 200 + homepage | `vercel.json` catch-all | Junk indexed | Real 404 after prerender; `noindex` on NotFound meanwhile | Needs care |
| 6 | **No city / export pages** — Mumbai, Delhi, Bangalore, Chennai, Pune, Hyderabad, Kolkata only as project mentions; no hreflang | routes; `schema.js` `areaServed: India` | Main reason not ranking "copper tube Mumbai" etc. | Substantive city + export (UAE, Africa) pages | Needs care (avoid thin pages) |
| 7 | **Address (NAP) conflicts** — site 5/2 GIDC Umbergaon; Google Business Profile reportedly "Mahavir Industries, 6/1 GIDC"; Privacy Policy says principal place Mumbai; no Mumbai address in schema | `schema.js`, `PrivacyPolicy.jsx`, `TermsOfService.jsx` | Weakens local-pack trust | Owner picks canonical addresses; add Mumbai office LocalBusiness + Business Profile | Owner decides facts |
| 8 | **Homepage video** 3.5 MB autoplay + hero videos 1.2–3.6 MB | `Home.jsx` | Mobile bandwidth | `preload="metadata"`, smaller mobile encode | Safe |
| 9 | **Images lack size/lazy hints** — 89 `<img>`: 4 lazy, 1 width/height, 0 srcset | `src/**/*.jsx` | Layout jumps (CLS), all download up front | width/height, lazy, `fetchpriority` hero | Safe |
| 10 | **Multiple H1s** — Contact, BlogPage, ToolsPage, WeightCalculator (3), CopperEstimator, calculator banners | listed files | Minor | One H1 per page | Safe |
| 11 | **Share/logo image** — `og-image.png` used as both logo and every share image | `index.html`, `schema.js` | Weak previews | Dedicated square `/logo.png` | Safe |
| 12 | **Leftovers** — `brands.png`, `brands2.png` in root; 10–11 MB catalogue PDF | `frontend/` | Slow PDF | Compress PDFs < 3 MB | Safe |

## Already good
- Strong build-time JSON-LD (Corporation, LocalBusiness + geo, Brand, WebSite) + per-route WebPage, Breadcrumb, Product, FAQ, BlogPosting.
- Good keyword-targeted titles/descriptions (`src/seo/pageMeta.js`) — but only after JS.
- Sitemap 47 URLs incl. ~23 blogs, auto-generated at build.
- Clean blog slugs; robots.txt fine; admin noindex.
- http / non-www → https://www (308).
- All images have alt; fonts self-hosted + preloaded; brotli; Vercel Mumbai edge (bom1).

## Top 20 heaviest images (`frontend/src/assets`)

| Size | File |
|---|---|
| 8.6 MB | Built/build3.png |
| 8.6 MB | Built/build5.png |
| 8.5 MB | Built/build2.png |
| 8.4 MB | Built/build6.png |
| 8.4 MB | Built/build8.jpg |
| 8.4 MB | Built/build7.png |
| 7.1 MB | insights/hvac.jpg |
| 7.1 MB | industries/medicalGas/heroImg.png |
| 7.0 MB | downloads/catalog-stack.png |
| 6.9 MB | about/machinery/machinary/Mask group-7.png |
| 6.9 MB | about/qualityAssurance/QAimg.png |
| 6.9 MB | about/machinery/machinary/Mask group.png |
| 6.8 MB | about/machinery/machinary/Mask group-2.png |
| 6.8 MB | about/machinery/machinary/Mask group-1.png |
| 6.7 MB | about/machinery/machinary/Mask group-4.png |
| 6.5 MB | industries/HVAC/hero2img.png |
| 6.4 MB | industries/HVAC/hero.png |
| 6.2 MB | about/machinery/machinary/Mask group-3.png |
| 6.2 MB | about/machinery/machinary/Mask group-6.png |
| 6.1 MB | industries/IndustrialAndProcessApplications/heroImg1.png |

Homepage heaviest: `homePage/precision-engineering.png` 5.4 MB, `standards-compliance.png` 3.5 MB, `india-map.png` 2.6 MB, `application-icons.png` 1.9 MB, `PC-BLUE-Photoroom.png` 1.4 MB.

## Suggested order (Phase 3)
1. Compress images + caching rule — safe, biggest win.
2. Route code-splitting + lazy jspdf.
3. Fix NAP + Mumbai office (owner confirms facts).
4. Prerendering + real 404.
5. City + export landing pages.
