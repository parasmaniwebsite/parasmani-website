# Phase 1 — Enquiries, Spam, Admin Speed, Security Fixes

**Date:** 2026-12-08 · **Status:** Draft, awaiting owner approval · **Ships as:** one PR, tested locally, nothing live without OK

Related reports: Security audit (kept private, not in the repo) · [Speed + SEO audit](../../audits/2026-12-08-speed-seo-audit.md)

---

## 1. Why

- Same person handles leads on WhatsApp and quotes on WhatsApp / email.
- Today: no alert when an enquiry arrives → leads seen late.
- Many enquiries are spam (marketing/finance agencies, brass/copper sellers).
- Full message only visible after clicking the eye icon.
- Admin panel feels slow.
- Security audit found real risks on the live site (private report).
- Website agency contract over → changes must be small, reviewed, reversible.

## 2. Goals

1. Know about every real lead within a minute, by email, with one-tap WhatsApp reply.
2. Spam kept out of the way, never silently lost.
3. Read full enquiries from the list; find any lead fast.
4. Close the Critical/High security holes that code can fix.
5. Admin loads fast.

**Non-goals (later phases):** notes / follow-up reminders per lead, WhatsApp alerts (paid API), rich blog editor, projects page + consultant form, self-serve quote form, image compression / SEO (Phase 3, separate PR).

**Anti-goals (failure even if it "works"):**
- A real customer's enquiry blocked or lost.
- Existing leads or blogs changed or deleted.
- Public site looks or behaves differently to visitors.
- Admin locked out.

## 3. What changes

### 3.1 Instant email alert
- Sent on every new **non-spam** enquiry (form + estimator), via Resend (already used for password reset).
- Contents: name, phone **with country code**, email, company, full message, source, estimator summary if present, time.
- **"Reply on WhatsApp"** button → `wa.me/<countrycode><number>`.
- Reply-To = customer's email → hitting Reply in mail writes to customer.
- All customer text HTML-escaped before going into the email.
- Email failure never blocks saving the lead (lead saved first, email after).
- Recipients from env var `LEAD_ALERT_EMAILS` (comma list) — no code change to add people.

### 3.2 Spam control (nothing auto-deleted)
- **Bots refused:**
  - Hidden "honeypot" field on both forms; filled → rejected silently.
  - Rate limit ~5 submissions / hour / IP, counted **in MongoDB** (works on Vercel serverless; in-memory doesn't).
  - Field length caps (name, phone, message).
- **Human junk saved but tagged:**
  - New fields: `isSpam`, `spamReason`.
  - Rules: keyword list (SEO, digital marketing, backlinks, website design, loan, funding, finance, crypto, "we supply", brass, scrap…), too many links, etc. List lives in one file, easy to edit.
  - Spam → own **Spam tab**, no email alert.
  - Buttons: **Mark spam / Not spam** to correct mistakes.

### 3.3 Better enquiry list
- Message preview (3 lines) in every row; click row → expands full text inline. Eye icon no longer needed.
- Search box: name, phone, email, company, message.
- Tabs: All · New · Contacted · Converted · Closed · Spam.
- Source filter: Enquiry Form / Project Estimator.
- Server-side paging (loads e.g. 50 at a time instead of everything).
- Existing date filter + CSV export kept.

### 3.4 Data fixes
- Save `countryCode` on new leads (currently dropped). Old leads untouched.
- Status update accepts only New / Contacted / Converted / Closed; unknown id → "not found".
- DB change is **additive only** (new optional fields). No migration, no edits to existing documents.

### 3.5 Security fixes (code)
| # | Fix | From audit |
|---|---|---|
| a | `npm audit fix` backend (mongoose, multer, body-parser, qs, proxy-addr, axios…), retest everything | Critical 1 |
| b | Login rate limit → shared MongoDB store | High 2 |
| c | Login: email must be plain string; one generic "Invalid credentials" message; `sanitizeFilter` on | High 3 |
| d | Security headers on site (CSP, X-Frame-Options DENY, nosniff, Referrer-Policy, HSTS includeSubDomains) + `helmet` on API | High 5, Low 14/15 |
| e | Upload limit: jpeg/png/webp only, max 5 MB | Medium 9 |
| f | Generic error messages to users, details only in logs; fix broken `/api/blog/categories/all` | Medium 8 |
| g | Validate admin inputs (`runValidators`, type checks) | Medium 10 |
| h | Admin creation: password rules, no hash in response | Medium 7 |

Deferred (decide later): shorter login session / cookie-based token (Medium 11), frontend `npm audit fix` (with Phase 3), untrack `backend/src/uploads`, remove dead test code.

**CSP care:** strict CSP can break fonts, ImageKit images, maps, videos, analytics. Plan: start in **report-only** mode or with an allow-list built from what the site actually loads; verify every page locally before enabling.

### 3.6 Admin speed
- Measure first: cold start time, DB connect, payload size, JS download.
- Then: paging (3.4), and split admin code out of the main public bundle so admin loads only what it needs.

## 4. Owner to-do (can't be done from code)

1. Vercel → backend project → Settings → Environment: check `JWT_SECRET` is long & random (32+ characters, not copied from any example). If unsure → rotate (all admins re-login once).
2. Same place: confirm `TRUST_PROXY=1`.
3. Render: delete old `parasmani.onrender.com` service if unused.
4. Tell: alert email address(es) → becomes `LEAD_ALERT_EMAILS`.
5. Resend → Domains: is `parasmanicopper.com` verified? If not, alerts only reach Resend account owner.

## 5. How it's tested before going live

- Run backend + frontend locally against a **local/test database**, never production data.
- Submit real, spam, honeypot and over-limit enquiries; check list, tabs, search, alerts.
- Log in / wrong password / rate limit / password reset still work.
- Click through every public page to confirm headers/CSP break nothing.
- Then PR → Vercel preview deployment → owner checks → merge.

## 6. Approaches considered

| Approach | Trade-off | Pick |
|---|---|---|
| **A. Extend current Express + Mongo + React admin** | Smallest change, reuses Resend/auth, low risk | ✅ |
| B. Move leads to a SaaS CRM (Zoho, HubSpot) | Rich features, but new tool to learn, data leaves site, monthly cost | ✗ for now |
| C. Rebuild admin with new framework | Big risk on live site, no agency to fall back on | ✗ |

Spam: rules + honeypot + rate limit chosen over CAPTCHA (CAPTCHA annoys real customers; can add Cloudflare Turnstile later if bots get past).

## 7. Left to builder

Exact keyword list tuning, page size, email styling (match existing password-reset email look), UI details matching current admin style.
