/**
 * Blog marks (## heading, - bullet, 1. numbered, | table |, **bold**, [text](url)):
 * parsing and stripping. Rendering is in BlogBody.jsx, which documents
 * the marks in full.
 */

const BULLET = /^[-*•]\s+(.*)$/;
const NUMBERED = /^(\d+)[.)]\s+(.*)$/;
const HEADING = /^(#{2,3})\s+(.*)$/;
const TABLE_ROW = /^\|.*\|$/;
const TABLE_DIVIDER = /^\|(\s*:?-{3,}:?\s*\|)+$/;

const tableCells = (line) =>
  line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());

/** Split the text into blocks: headings, paragraphs, lists and tables. */
export const parseBlogContent = (text) => {
  const blocks = [];
  for (const raw of (text || "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;

    // Table: rows of | cell | cell |, with a |---|---| line under the header.
    // Without that line the rows stay plain paragraphs, as they were before.
    if (TABLE_ROW.test(line)) {
      const last = blocks[blocks.length - 1];
      if (TABLE_DIVIDER.test(line)) {
        if (last?.type === "p" && TABLE_ROW.test(last.text) && !TABLE_DIVIDER.test(last.text)) {
          blocks[blocks.length - 1] = { type: "table", head: tableCells(last.text), rows: [] };
        }
        continue;
      }
      if (last?.type === "table") {
        last.rows.push(tableCells(line));
        continue;
      }
    }

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({ type: heading[1].length === 2 ? "h2" : "h3", text: heading[2] });
      continue;
    }

    const bullet = line.match(BULLET);
    if (bullet) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "ul") last.items.push(bullet[1]);
      else blocks.push({ type: "ul", items: [bullet[1]] });
      continue;
    }

    const numbered = line.match(NUMBERED);
    if (numbered) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "ol") last.items.push(numbered[2]);
      else blocks.push({ type: "ol", start: Number(numbered[1]), items: [numbered[2]] });
      continue;
    }

    blocks.push({ type: "p", text: line });
  }
  return blocks;
};

/** Text with the marks removed, for search snippets and previews. */
export const stripBlogMarks = (line) =>
  (line || "")
    .replace(/^#{2,3}\s+/, "")
    .replace(/^[-*•]\s+/, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1");

const FAQ_HEADING = /^(frequently asked questions|faqs?)$/i;

/**
 * Question and answer pairs from a post's FAQ section, for FAQPage schema.
 *
 * Reads only what the page visibly shows as an FAQ: a `## Frequently asked
 * questions` heading followed by `### Question?` sub-headings, each answered
 * by the paragraphs and list items under it. The section ends at the next
 * `##` heading. A post that writes its FAQ another way (question and answer
 * in one paragraph) yields nothing, rather than a guess.
 */
export const extractBlogFaqs = (text) => {
  const faqs = [];
  let inFaq = false;
  let current = null;

  for (const block of parseBlogContent(text)) {
    if (block.type === "h2") {
      inFaq = FAQ_HEADING.test(stripBlogMarks(block.text).trim());
      current = null;
      continue;
    }
    if (!inFaq) continue;

    if (block.type === "h3") {
      current = { question: stripBlogMarks(block.text).trim(), parts: [] };
      faqs.push(current);
      continue;
    }
    if (!current) continue;

    if (block.type === "table") continue;
    const lines = block.type === "p" ? [block.text] : block.items;
    current.parts.push(...lines.map((line) => stripBlogMarks(line).trim()));
  }

  return faqs
    .map(({ question, parts }) => ({ question, answer: parts.filter(Boolean).join(" ") }))
    .filter(({ question, answer }) => question && answer);
};
