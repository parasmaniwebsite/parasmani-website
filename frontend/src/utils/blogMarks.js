/**
 * Blog marks (## heading, - bullet, 1. numbered, **bold**, [text](url)):
 * parsing and stripping. Rendering is in BlogBody.jsx, which documents
 * the marks in full.
 */

const BULLET = /^[-*•]\s+(.*)$/;
const NUMBERED = /^(\d+)[.)]\s+(.*)$/;
const HEADING = /^(#{2,3})\s+(.*)$/;

/** Split the text into blocks: headings, paragraphs and lists. */
export const parseBlogContent = (text) => {
  const blocks = [];
  for (const raw of (text || "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;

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
