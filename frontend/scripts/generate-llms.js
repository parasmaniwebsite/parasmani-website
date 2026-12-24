/**
 * Writes public/llms.txt: a plain-Markdown summary of the site for AI
 * assistants and AI search crawlers (the llmstxt.org convention).
 *
 * Generated at build, like sitemap.xml, so it never drifts from the site:
 *  - page titles and descriptions come from src/seo/pageMeta.js, the same
 *    client-approved copy the pages themselves use;
 *  - blog posts come from the live API, so a new post is listed on the next
 *    deploy without anyone editing this file.
 *
 * Company facts below are limited to what src/seo/schema.js already states.
 * Don't add a claim here that the site does not visibly make.
 *
 * If the blog API is unreachable the file is still written, without the blog
 * section, so a backend outage never fails the build.
 */
import fs from "fs";
import path from "path";
import { pageMeta, SITE_URL } from "../src/seo/pageMeta.js";
import { blogMetaDescription } from "../src/seo/blogDescription.js";

const API_URL = "https://api.parasmanicopper.com/api/blog";

const SECTIONS = [
  ["Products", ["/products", "/straight-copper-tubes", "/pancake-copper-coil", "/copper-fittings", "/vrf-copper-tubes"]],
  [
    "Industries and applications",
    ["/industry", "/hvac-refrigeration", "/medical-gas", "/household-fuel-gas", "/plumbing-water-supply", "/industrial-process-application"],
  ],
  [
    "Where we supply",
    [
      "/copper-tubes-maharashtra-goa",
      "/copper-tubes-gujarat-rajasthan-mp",
      "/copper-tubes-north-india",
      "/copper-tubes-east-central-india",
      "/copper-tubes-north-east-india",
      "/copper-tubes-south-india",
      "/copper-tubes-export",
    ],
  ],
  ["Company and quality", ["/about", "/quality", "/certifications", "/contact"]],
  ["Tools", ["/weight-calculator", "/pressure-calculator", "/project-estimator", "/unit-converter"]],
  ["Reference", ["/copper-tube-size-chart", "/copper-tube-standards"]],
  ["Resources", ["/downloads", "/blogs"]],
];

const oneLine = (text) => String(text || "").replace(/\s+/g, " ").trim();

const link = (route) => {
  const meta = pageMeta[route];
  if (!meta) throw new Error(`llms.txt: no pageMeta entry for ${route}`);
  const url = route === "/" ? `${SITE_URL}/` : `${SITE_URL}${route}`;
  return `- [${oneLine(meta.title)}](${url}): ${oneLine(meta.description)}`;
};

async function fetchBlogs() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const data = await response.json();
    if (!data.success || !Array.isArray(data.blogs)) throw new Error("unexpected response");
    return data.blogs.filter((blog) => blog.slug && blog.title);
  } catch (error) {
    console.warn(`llms.txt: blog list skipped (${error.message}).`);
    return [];
  }
}

async function generate() {
  const blogs = await fetchBlogs();

  const lines = [
    "# Parasmani Copper",
    "",
    "> Parasmani Tubes Copper Pvt. Ltd. is a BIS, ISO 9001:2015, ISO 14001:2015 and ISO 45001:2018 certified manufacturer of seamless copper tubes, pancake copper coils and copper fittings in Umbergaon, Gujarat, India, supplying HVAC/R, medical gas, plumbing and industrial applications across India and for export.",
    "",
    "- Legal name: Parasmani Tubes Copper Pvt. Ltd. (brand: Parasmani)",
    "- Experience: copper tube manufacturing expertise since 1989, at the same plant in Umbergaon",
    "- Plant: 5/2, GIDC, Umbergaon, Gujarat, India",
    "- Products: seamless straight copper tubes, pancake copper coils, copper fittings (elbows, couplings and more)",
    "- Certifications: BIS licence under IS 10773, ISO 9001:2015, ISO 14001:2015, ISO 45001:2018",
    "- Sales enquiries: sales@parasmanicopper.com, +91 98191 34044",
    `- Website: ${SITE_URL}/`,
    "",
    "Specifications, sizes and standards for each product are on its product page; certificates are on the Certifications page.",
    "",
  ];

  for (const [heading, routes] of SECTIONS) {
    lines.push(`## ${heading}`, "", ...routes.map(link), "");
  }

  if (blogs.length) {
    lines.push("## Technical articles", "");
    for (const blog of blogs) {
      // The same snippet the post uses for its meta description. The API's own
      // `description` field is a kicker such as "EXPORT GUIDE · 7 MIN READ".
      const description = oneLine(blogMetaDescription(blog));
      lines.push(
        `- [${oneLine(blog.title)}](${SITE_URL}/blog/${encodeURIComponent(blog.slug)})${description ? `: ${description}` : ""}`,
      );
    }
    lines.push("");
  }

  lines.push("## Optional", "", link("/"), link("/privacy-policy"), link("/terms-of-service"), "");

  const outputPath = path.join(process.cwd(), "public", "llms.txt");
  fs.writeFileSync(outputPath, lines.join("\n"), "utf8");
  console.log(`llms.txt written: ${outputPath} (${blogs.length} articles).`);
}

generate().catch((error) => {
  console.error("llms.txt generation failed:");
  console.error(error);
  process.exit(1);
});
