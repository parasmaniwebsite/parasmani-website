# Admin "Site Content": packaging and certificate cards

## Why
Packaging photos/text and certificate cards change from time to time (new
packaging, renewed ISO/BIS certificates). Today every change needs a developer.
The owner wants to change them from the admin panel and keep a dated record.

## Scope (agreed with owner)
- Packaging sections on Straight Copper Tube (4 items), Pancake Coil (4) and
  Copper Fittings (3): replace the big photo, edit title and description.
  The number of items stays fixed. Small icons are not editable.
- Certificates tab on /certifications: the 6 cards. Per card: shown or
  "Coming Soon", label (e.g. "ISO Certificate"), title, sub-line (issuer /
  licence no.), image.
- Not in scope: brand/approval logos, adding/removing packaging items.
- Every change is logged with date and admin email; earlier images stay
  stored and any logged change can be restored.

## Approaches considered
1. **Overrides on top of built-in defaults (chosen).** Current text and
   images stay in code as defaults. MongoDB stores only what the admin
   changed, per item. Pages render defaults instantly and apply overrides
   when the API answers; if the API is down, the site looks as it does today.
2. Move all content to the database. Site depends on the API for these
   sections; empty sections on a cold start or outage. Rejected.
3. Generic "edit any image" CMS. Larger, easy to break layouts. Rejected.

## Design
Backend (`/api/content`):
- `SiteContent { key, items: [{ index, fields: Mixed }] }`, one document per
  section. Keys and item counts are a fixed whitelist:
  `packaging-sct` 4, `packaging-pancake` 4, `packaging-fittings` 3,
  `certificates` 6.
- Allowed fields: packaging `label`, `desc`, `image`; certificates `type`,
  `title`, `issuer`, `image`, `isAvailable`. Text max 60 chars for labels/
  titles, 400 for descriptions.
- `GET /api/content/:key` public; short cache header.
- `PUT /api/content/:key/:index` admin, multipart: text fields and an
  optional `image` (JPG/PNG/WebP, existing 5 MB upload rules) uploaded to
  ImageKit folder `/site-content`.
- `ContentChange { key, index, field, before, after, adminEmail, createdAt }`
  per changed field. `GET /api/content/:key/history` and
  `POST /api/content/history/:id/restore` (admin) re-apply `before`.
- Old ImageKit files are never deleted (needed for restore).

Frontend:
- `src/content/siteContentDefaults.js` holds the default item lists (moved out
  of the pages, same values).
- `useSiteContent(key, defaults)` fetches once per page view, merges
  overrides by index, caches the last answer in localStorage so repeat
  visitors see the current version without a swap.
- Images are resized in the browser before upload (max 1920px wide, WebP;
  certificates at higher quality) so uploads stay well under Vercel's
  4.5 MB request limit and the site stays fast.
- Admin page "Site Content": choose a section, edit each item (preview of the
  current image, replace, text fields, Save), and a History list with
  Restore.

## Left to the builder
Exact admin layout; mirrors existing admin styling.
