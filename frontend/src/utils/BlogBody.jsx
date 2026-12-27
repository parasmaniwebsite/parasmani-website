/**
 * Blog post body: plain text from Admin → Blogs, with a few simple marks.
 *
 *   ## Heading          section heading (h2)
 *   ### Sub-heading     smaller heading (h3)
 *   - item  or  * item  bullet point
 *   1. item             numbered point (keeps its own number)
 *   | A | B |         table row; the first row is the header and must be
 *   |---|---|           followed by a divider line like this one
 *   **bold text**       bold, anywhere in a line
 *   [text](https://…)   link; also /path for a page on this site
 *
 * Every other line is a paragraph, exactly as before, so posts written
 * without marks look the same. Posts already used "- " and "1. " lines,
 * which used to show as plain lines with the dash; they now become lists.
 *
 * Output is React elements only, never raw HTML, so nothing typed in admin
 * can inject markup or script. Links accept only http(s) and site paths.
 * Parsing lives in blogMarks.js. With `autoLink`, the first mention of a
 * product, industry or region is linked to its page (blogAutoLinks.js);
 * headings are never linked.
 */
import SwipeTable from "../components/SwipeTable";
import { Link } from "react-router-dom";
import { parseBlogContent } from "./blogMarks";
import { autoLinkPieces, createAutoLinkState } from "./blogAutoLinks";

const SAFE_HREF = /^(https?:\/\/|\/(?!\/))/i;
const LINK_CLASS = "text-[#C68345] underline underline-offset-2 hover:text-[#19234D]";

/** Plain text with automatic internal links (see blogAutoLinks.js). */
const renderPlain = (text, keyBase, auto) => {
  if (!auto) return [text];
  return autoLinkPieces(text, auto).map((piece, i) =>
    piece.path ? (
      <Link key={`${keyBase}-a${i}`} to={piece.path} className={LINK_CLASS}>
        {piece.text}
      </Link>
    ) : (
      piece.text
    ),
  );
};

/** **bold** and [text](url) inside one line. `auto` turns on automatic links. */
const renderInline = (text, keyBase, auto) => {
  const out = [];
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match;
  let i = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) out.push(...renderPlain(text.slice(last, match.index), `${keyBase}-p${i}`, auto));
    const key = `${keyBase}-${i++}`;
    if (match[1] !== undefined) {
      out.push(
        <strong key={key} className="font-semibold text-[#272727]">
          {match[1]}
        </strong>,
      );
    } else {
      const [, , label, href] = match;
      if (!SAFE_HREF.test(href)) out.push(label);
      else if (href.startsWith("/"))
        out.push(
          <Link key={key} to={href} className={LINK_CLASS}>
            {label}
          </Link>,
        );
      else
        out.push(
          <a key={key} href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
            {label}
          </a>,
        );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) out.push(...renderPlain(text.slice(last), `${keyBase}-pe`, auto));
  return out;
};

/** The post body as React elements, styled to match the article text. */
const BlogBody = ({ text, autoLink = false }) => {
  const auto = autoLink ? createAutoLinkState(text) : null;
  return parseBlogContent(text).map((block, b) => {
    const key = `b${b}`;
    switch (block.type) {
      case "h2":
        return (
          <h2 key={key} className="h2 pt-4 text-[#272727]">
            {renderInline(block.text, key)}
          </h2>
        );
      case "h3":
        return (
          <h3 key={key} className="font-albert pt-2 text-[20px] font-medium leading-[1.4] text-[#272727]">
            {renderInline(block.text, key)}
          </h3>
        );
      case "ul":
        return (
          <ul key={key} className="list-disc space-y-2 pl-6 opacity-90 marker:text-[#C68345]">
            {block.items.map((item, i) => (
              <li key={i}>{renderInline(item, `${key}-${i}`, auto)}</li>
            ))}
          </ul>
        );
      case "ol":
        return (
          <ol
            key={key}
            start={block.start}
            className="list-decimal space-y-2 pl-6 opacity-90 marker:font-semibold marker:text-[#C68345]"
          >
            {block.items.map((item, i) => (
              <li key={i}>{renderInline(item, `${key}-${i}`, auto)}</li>
            ))}
          </ol>
        );
      case "table":
        // Same look as the weight chart table on /weight-calculator.
        return (
          <SwipeTable key={key} className="rounded-2xl border border-gray-100">
            <table className="w-full min-w-[560px] border-collapse table-auto text-left">
              <thead>
                <tr className="bg-[#EFE5DA] text-[#272727] font-albert text-[12px] uppercase tracking-[0.12em]">
                  {block.head.map((cell, i) => (
                    <th key={i} scope="col" className="py-[18px] px-4 font-normal">
                      {renderInline(cell, `${key}-h${i}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-albert text-[14px] text-[#4B5563]">
                {block.rows.map((row, r) => (
                  <tr key={r} className="hover:bg-gray-50/60 transition-colors duration-150">
                    {block.head.map((_, c) =>
                      c === 0 ? (
                        <th key={c} scope="row" className="py-3 px-4 font-medium text-[#272727]">
                          {renderInline(row[c] || "", `${key}-${r}-${c}`)}
                        </th>
                      ) : (
                        <td key={c} className="py-3 px-4">
                          {renderInline(row[c] || "", `${key}-${r}-${c}`)}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </SwipeTable>
        );
      default:
        return (
          <p key={key} className="opacity-90">
            {renderInline(block.text, key, auto)}
          </p>
        );
    }
  });
};

export default BlogBody;
