# Phase 1 — Enquiries, Spam, Security Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Instant lead alerts, spam separation, a readable/searchable enquiry list, and the code-fixable Critical/High security fixes — without changing anything a visitor sees.

**Architecture:** Extend existing Express 5 + Mongoose backend (runs on Vercel serverless) and React admin. Rate limits move to a MongoDB-backed `express-rate-limit` store so they survive serverless instances. Spam = pure scoring function + honeypot + per-IP limit; spam is saved and tagged, never deleted.

**Tech Stack:** Node 26, Express 5, Mongoose 8, express-rate-limit 8, Resend, helmet; tests: `node:test` + `supertest` + `mongodb-memory-server`. Frontend React 19 + Vite + Tailwind 4 (no test runner → verified in browser).

**Spec:** `docs/superpowers/specs/2026-12-08-admin-enquiries-security-phase1-design.md`

## Global Constraints

- DB change additive only: new optional fields; never rewrite/delete existing documents.
- Lead saved before any email; email failure never fails the request.
- Status enum exactly: `New`, `Contacted`, `Converted`, `Closed`.
- Alert recipients from env `LEAD_ALERT_EMAILS` (comma-separated); unset → no alert, log warning.
- Contact limiter: 5 submissions / hour / IP. Login limiter: 10 failed / 15 min / IP (unchanged values).
- Upload: `image/jpeg`, `image/png`, `image/webp` only; max 5 MB; 1 file.
- Errors to clients: generic message; details only in `console.error`.
- Public visitor-facing pages must look and behave the same.
- Tests never touch production DB (in-memory Mongo only).

## Review Focus

1. Existing leads with no `isSpam`/`countryCode` field → must show in All/New tabs (query `isSpam: { $ne: true }`, not `false`).
2. Honeypot filled → respond 201-looking success (bots learn nothing) but save nothing.
3. Phone with spaces/dashes/leading 0 → WhatsApp link digits only, country code prefixed once.
4. Message containing `<script>` / HTML → escaped in alert email.
5. CSV export must still export all filtered leads, not one page.

---

### Task 1: Test harness

**Files:** Modify `backend/package.json` (devDeps + `"test": "node --test test/"`); Create `backend/test/helpers.js`.

**Interfaces — Produces:** `startTestDb(): Promise<void>` (sets `MONGO_URI` to in-memory server, `JWT_SECRET=test-secret`), `stopTestDb()`, `getApp(): Promise<Express>` (dynamic import of `src/app.js` after env set), `makeAdminToken(): Promise<string>`.

- [ ] Install `supertest mongodb-memory-server` as devDependencies.
- [ ] Write `test/health.test.js`: GET `/health` → 200 `{status:"ok"}`. Run `npm test` → PASS.
- [ ] Commit.

### Task 2: Backend dependency + platform hardening

**Files:** `backend/package.json`, `backend/package-lock.json`, `backend/src/app.js`, `backend/src/controllers/blogController.js` (`getBlogCategories`), all controllers' catch blocks.

**Interfaces — Produces:** `sendServerError(res, error, context: string)` in `backend/src/utils/http.js` → `500 {success:false, message:"Something went wrong. Please try again."}`.

- [ ] Test `test/hardening.test.js`: `/health` has no `x-powered-by`; has `x-content-type-options: nosniff`; GET `/api/blog/categories/all` → 200 array.
- [ ] Run → FAIL.
- [ ] `npm audit fix` (no `--force`); add `helmet` (API only, `contentSecurityPolicy:false` since API serves JSON); `mongoose.set("sanitizeFilter", true)` in `db.js`; fix `getBlogCategories` to populate category names; replace `error.message` responses with `sendServerError`.
- [ ] `npm test` → PASS; `npm audit --omit=dev` → no critical/high (except documented imagekit).
- [ ] Commit.

### Task 3: Mongo rate-limit store + login hardening

**Files:** Create `backend/src/models/RateLimit.js`, `backend/src/utils/mongoRateLimitStore.js`; Modify `rateLimiters.js`, `authController.js` (`loginAdmin`, `registerAdmin`).

**Interfaces — Produces:** `class MongoStore { constructor({ prefix }) ; init(options); increment(key) → {totalHits, resetTime}; decrement(key); resetKey(key) }` (express-rate-limit v8 Store). Model `RateLimit { key: String unique, hits: Number, resetAt: Date (TTL index expireAfterSeconds:0) }`. Exports `contactLimiter` (5/h).

- [ ] Tests `test/auth.test.js`:
  - wrong email and wrong password both → 400 `{message:"Invalid email or password"}`.
  - `email: {"$regex":"^a"}` → 400 same message.
  - 11th failed login from same IP within window → 429.
  - register with 3-char password → 400; success response has no `password` field.
- [ ] Run → FAIL.
- [ ] Implement store (atomic `findOneAndUpdate` with `$inc`, upsert; reset window when `resetAt` past); wire all limiters to it; string checks + generic message in login; `validatePassword` + strip hash in register.
- [ ] `npm test` → PASS. Commit.

### Task 4: Uploads + admin input validation

**Files:** `uploadMiddleware.js`, `contactController.js` (`updateContactStatus`), `blogController.js` (`updateBlog`), `categoryController.js` (`createCategory`), blog/category routes (multer error → 400).

- [ ] Tests: upload `text/html` → 400; 6 MB image → 400; status `"Hacked"` → 400; unknown id → 404; valid status → 200.
- [ ] Run → FAIL. Implement (`fileFilter`, `limits:{fileSize:5*1024*1024, files:1}`, `runValidators:true`, string checks). → PASS. Commit.

### Task 5: Spam scoring + contact intake

**Files:** Create `backend/src/utils/spam.js`; Modify `models/Contact.js` (add `countryCode: String`, `isSpam: Boolean`, `spamReason: String`), `contactController.js` (`createContact`), `contactRoute.js`.

**Interfaces — Produces:** `scoreSpam({ fullName, email, message, company }) → { isSpam: boolean, reason: string|null }`. `SPAM_KEYWORDS` array exported from same file. Honeypot field name: `website`.

- [ ] Tests `test/spam.test.js`: "We offer SEO and digital marketing services" → spam, reason mentions keyword; message with 3+ URLs → spam; "Need 500 m of 12.7mm ACR copper tube for Mumbai project" → not spam; "We are brass scrap suppliers" → spam.
- [ ] Tests `test/contact.test.js`: honeypot filled → 201, nothing in DB; spam message → saved `isSpam:true`; real → `isSpam:false`, `countryCode:"91"` saved; message > 5000 chars → 400; 6th post same IP in hour → 429.
- [ ] Run → FAIL. Implement (caps: name 120, phone 30, email 200, message 5000, company 200). → PASS. Commit.

### Task 6: Lead alert email

**Files:** `backend/src/utils/sendEmail.js` (+ `sendLeadAlert(contact)`), Create `backend/src/utils/leadFormat.js`; call in `createContact` for non-spam.

**Interfaces — Produces:** `escapeHtml(s) → string`; `whatsappLink(countryCode, phone) → string|null` (`https://wa.me/<digits>`; strip non-digits, strip leading 0s, prefix country code unless number already starts with it and is > 10 digits); `sendLeadAlert(contact) → Promise<boolean>` (Reply-To = contact.email when present; await with 5 s timeout).

- [ ] Tests `test/leadFormat.test.js`: `escapeHtml("<b>&")` → `"&lt;b&gt;&amp;"`; `whatsappLink("91","098765-43210")` → `https://wa.me/919876543210`; `whatsappLink("91","919876543210")` → same; `whatsappLink(undefined,"9876543210")` → `https://wa.me/919876543210` (default 91).
- [ ] Test: createContact with `LEAD_ALERT_EMAILS` unset still 201.
- [ ] Run → FAIL. Implement. → PASS. Commit.

### Task 7: Enquiry list API (paging, search, tabs, spam toggle)

**Files:** `contactController.js` (`getContacts`, new `setContactSpam`), `contactRoute.js` (`PATCH /:id/spam`).

**Interfaces — Produces:** `GET /api/contact?page=1&limit=50&status=New|...&tab=spam&source=...&q=text&from=YYYY-MM-DD&to=YYYY-MM-DD` → `{success, contacts, total, page, pages, counts:{all,New,Contacted,Converted,Closed,spam}}`. `limit` max 5000 (CSV export). `q` regex-escaped, case-insensitive over fullName, contactNumber, email, company, message. Non-spam tabs use `isSpam: {$ne:true}`. `PATCH /api/contact/:id/spam {isSpam:boolean}` → updated contact.

- [ ] Tests: paging returns 50 of 60; `q` finds by phone; `q="(.*"` doesn't 500; spam tab only spam; legacy doc without `isSpam` appears in All; counts correct; spam toggle works; unauth → 401.
- [ ] Run → FAIL. Implement. → PASS. Commit.

### Task 8: Admin enquiries UI

**Files:** `frontend/src/pages/admin/AdminContact.jsx`, `frontend/src/components/admin/ContactTable.jsx`, `frontend/src/pages/admin/Dashboard.jsx` (use `total`).

- [ ] Tabs with counts; search box (debounced 300 ms); source filter; date filter → server params; pagination controls.
- [ ] Row: 3-line message preview, click toggles full text; phone shows `+<countryCode>`; WhatsApp button; Spam / Not spam button; spam reason badge on spam rows.
- [ ] CSV export fetches with `limit=5000` + current filters.
- [ ] Verify in browser against local backend with seeded test data. Commit.

### Task 9: Public forms

**Files:** `frontend/src/components/EnquiryForm.jsx`, `frontend/src/pages/CopperEstimator.jsx`.

- [ ] Hidden `website` input (off-screen, `tabIndex=-1`, `autoComplete="off"`, `aria-hidden`), sent in payload; estimator sends `countryCode:"91"`.
- [ ] Show friendly message on 429.
- [ ] Verify visually unchanged + submit works locally. Commit.

### Task 10: Site headers + admin bundle split

**Files:** `frontend/vercel.json`, `frontend/src/App.jsx`.

- [ ] Headers on `/(.*)`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `Content-Security-Policy-Report-Only` (allow-list from what pages load).
- [ ] `/assets/(.*)` → `Cache-Control: public, max-age=31536000, immutable`.
- [ ] Admin pages via `React.lazy` + `Suspense`.
- [ ] `npm run build` OK; preview build, click through every public page + admin, console clean of CSP violations worth blocking. Commit.

### Task 11: Docs

- [ ] Update `PROJECT-NOTES.md` (backend on Vercel; new env `LEAD_ALERT_EMAILS`; spam word list location) and `backend/.env.example`. Commit.
