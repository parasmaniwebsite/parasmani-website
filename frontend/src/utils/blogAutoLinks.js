/**
 * Automatic internal links for blog posts.
 *
 * Each rule links the FIRST place a phrase appears in a post to the matching
 * page on this site, so older and new posts all point readers (and search
 * engines) to the product, industry and region pages. A post that already
 * links a page by hand is left alone for that page; a phrase inside a
 * heading, bold text or an existing link is never touched.
 *
 * To change what links where, edit RULES. Order matters: the first rule that
 * matches a piece of text wins it. MAX_LINKS keeps a post from looking spammy.
 */

const RULES = [
  { path: "/medical-gas", pattern: /\bmedical[- ]gas\b/i },
  { path: "/pancake-copper-coil", pattern: /\bpancake (?:copper )?coils?\b/i },
  { path: "/vrf-copper-tubes", pattern: /\b(?:PTP K-Series|VR[FV] (?:copper|piping|systems?|networks?|projects?))\b/ },
  { path: "/copper-fittings", pattern: /\bcopper fittings?\b/i },
  { path: "/straight-copper-tubes", pattern: /\b(?:IS 10773|straight copper tubes?)\b/i },
  { path: "/certifications", pattern: /\bBIS\b/ },
  { path: "/copper-tube-standards", pattern: /\b(?:ASTM B280|EN 12735|EN 1057|EN 13348)\b/ },
  { path: "/copper-tube-size-chart", pattern: /\bcopper (?:tube|pipe) (?:sizes|size chart)\b|\bsize chart\b/i },
  { path: "/hvac-refrigeration", pattern: /\bHVAC(?:\/R)?\b/ },
  { path: "/household-fuel-gas", pattern: /\b(?:LPG|PNG|fuel gas)\b/ },
  { path: "/plumbing-water-supply", pattern: /\bcopper plumbing\b/i },
  { path: "/quality", pattern: /\bquality (?:lab|assurance)\b/i },
  { path: "/copper-tubes-maharashtra-goa", pattern: /\b(?:Mumbai|Maharashtra|Goa)\b/ },
  { path: "/copper-tubes-export", pattern: /\b(?:Kenya|UAE|GCC|Africa)\b/ },
];

const MAX_LINKS = 6;

/** Paths a post already links to by hand, from its raw text. */
export const manualLinkPaths = (text) =>
  new Set([...(text || "").matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]));

/** Fresh per-post state: which pages are already linked. */
export const createAutoLinkState = (text) => ({ used: manualLinkPaths(text), count: 0 });

/**
 * Split plain text into pieces: { text } or { text, path } for a link.
 * Updates `state` so each page is linked once per post.
 */
export const autoLinkPieces = (text, state) => {
  let pieces = [{ text }];
  for (const { path, pattern } of RULES) {
    if (state.count >= MAX_LINKS) break;
    if (state.used.has(path)) continue;
    for (let i = 0; i < pieces.length; i++) {
      if (pieces[i].path) continue;
      const m = pieces[i].text.match(pattern);
      if (!m) continue;
      const s = pieces[i].text;
      const next = [
        { text: s.slice(0, m.index) },
        { text: m[0], path },
        { text: s.slice(m.index + m[0].length) },
      ].filter((p) => p.text);
      pieces = [...pieces.slice(0, i), ...next, ...pieces.slice(i + 1)];
      state.used.add(path);
      state.count += 1;
      break;
    }
  }
  return pieces;
};
