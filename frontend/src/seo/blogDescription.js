/**
 * The meta description for a blog post (search snippet, Open Graph, JSON-LD).
 *
 * Posts are entered in Admin → Blogs, where the "description" field has been
 * used for the small label above the article ("EXPORT GUIDE · 7 MIN READ").
 * That label is fine on the page but useless as a search snippet, so when the
 * field looks like one, the snippet is taken from the opening of the article
 * instead. A real description written in admin is always used as-is.
 *
 * Only the <head> tags and structured data use this. The label still shows on
 * the page unchanged.
 */
const MAX_LENGTH = 155;
const MIN_REAL_DESCRIPTION = 70;
const MIN_PARAGRAPH = 80;

const clean = (text) => (text || "").replace(/\s+/g, " ").trim();

// "EXPORT GUIDE · 7 MIN READ", "VRF / VRV · 6 MIN READ" and similar.
const looksLikeLabel = (text) =>
  !text || text.length < MIN_REAL_DESCRIPTION || /\bmin(ute)?s?\s+read\b/i.test(text);

// Whole sentences up to MAX_LENGTH; failing that, cut at a word with an ellipsis.
const shorten = (text) => {
  if (text.length <= MAX_LENGTH) return text;
  // Split after . ! ? (plus any closing quote or bracket) followed by a space,
  // so a sentence opening with a quoted question stays whole.
  const sentences = text.split(/(?<=[.!?]["'”’)]*)\s+/);
  let out = "";
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > MAX_LENGTH) break;
    out = next;
  }
  if (out.length >= MIN_REAL_DESCRIPTION) return out;
  const cut = text.slice(0, MAX_LENGTH - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:–—-]+$/, "")}…`;
};

export const blogMetaDescription = (blog) => {
  const own = clean(blog?.description);
  if (!looksLikeLabel(own)) return own;

  // First real paragraph of the article. Skips heading lines such as
  // "The Gulf Runs on Cooling, and Cooling Runs on Copper" (short, or not
  // ending like a sentence) and the title repeated at the top of the content.
  const title = clean(blog?.title).toLowerCase();
  const paragraph = (blog?.content || "")
    .split("\n")
    .map(clean)
    .find(
      (line) =>
        line.length >= MIN_PARAGRAPH &&
        /[.!?…]["'”’)]*$/.test(line) &&
        line.toLowerCase() !== title,
    );

  if (paragraph) return shorten(paragraph);
  return own || null;
};
