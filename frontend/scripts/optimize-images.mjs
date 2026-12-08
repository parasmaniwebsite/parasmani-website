// One-off image optimiser: converts PNG/JPEG files in src/assets to WebP,
// capped at a sensible display width, and rewrites the imports that point at
// them. Run again whenever new PNG/JPEG images are added:
//
//   node scripts/optimize-images.mjs          (dry run: prints the plan)
//   node scripts/optimize-images.mjs --write  (converts, rewrites, deletes originals)
//
// A file is only replaced when the WebP is smaller. Originals stay in git
// history, so any image can be restored from there.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = path.join(ROOT, "src", "assets");
const SRC = path.join(ROOT, "src");
const WRITE = process.argv.includes("--write");

const MAX_WIDTH = 1920;
// Certificates and brand logos carry small text: keep them sharper.
const DETAIL_DIRS = [path.join(ASSETS, "certifications")];
const IMAGE_RE = /\.(png|jpe?g)$/i;
const CODE_RE = /\.(jsx?|css)$/i;

async function walk(dir, filter) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full, filter)));
    else if (filter.test(entry.name)) out.push(full);
  }
  return out;
}

function targetName(file, collisions) {
  const ext = path.extname(file);
  const base = file.slice(0, -ext.length);
  // foo.png and foo.jpg in one folder would both become foo.webp
  return collisions.has(base.toLowerCase())
    ? `${base}-${ext.slice(1).toLowerCase()}.webp`
    : `${base}.webp`;
}

async function convert(file, out) {
  const detail = DETAIL_DIRS.some((d) => file.startsWith(d));
  const input = sharp(file, { limitInputPixels: false }).rotate();
  const meta = await input.metadata();
  const pipeline =
    meta.width > MAX_WIDTH
      ? input.resize({ width: MAX_WIDTH, withoutEnlargement: true })
      : input;
  return pipeline
    .webp({ quality: detail ? 90 : 80, alphaQuality: 90, effort: 5 })
    .toBuffer()
    .then((buf) => ({ buf, width: meta.width }));
}

const images = await walk(ASSETS, IMAGE_RE);
const counts = new Map();
for (const f of images) {
  const key = f.slice(0, -path.extname(f).length).toLowerCase();
  counts.set(key, (counts.get(key) || 0) + 1);
}
const collisions = new Set([...counts].filter(([, n]) => n > 1).map(([k]) => k));

const renamed = new Map(); // absolute original -> absolute webp
let before = 0;
let after = 0;
for (const file of images) {
  const size = (await fs.stat(file)).size;
  const out = targetName(file, collisions);
  const { buf } = await convert(file, out);
  before += size;
  if (buf.length >= size) {
    after += size;
    console.log(`keep  ${path.relative(ROOT, file)} (WebP not smaller)`);
    continue;
  }
  after += buf.length;
  renamed.set(path.normalize(file), path.normalize(out));
  if (WRITE) {
    await fs.writeFile(out, buf);
    await fs.unlink(file);
  }
}

// Rewrite string literals in code that resolve to a converted file.
const codeFiles = await walk(SRC, CODE_RE);
let edits = 0;
const unresolved = [];
for (const file of codeFiles) {
  const text = await fs.readFile(file, "utf8");
  const next = text.replace(
    /(["'])([^"'\n]+\.(?:png|jpe?g))\1/gi,
    (match, quote, spec) => {
      if (!spec.startsWith(".")) return match;
      const abs = path.normalize(path.resolve(path.dirname(file), spec));
      const target = renamed.get(abs);
      if (!target) {
        if (abs.startsWith(ASSETS)) unresolved.push(`${path.relative(ROOT, file)}: ${spec}`);
        return match;
      }
      edits += 1;
      const rel = path.relative(path.dirname(file), target).split(path.sep).join("/");
      return quote + (rel.startsWith(".") ? rel : `./${rel}`) + quote;
    }
  );
  if (next !== text && WRITE) await fs.writeFile(file, next);
}

const mb = (n) => (n / 1048576).toFixed(1);
console.log(
  `${images.length} images, ${renamed.size} converted, ${mb(before)} MB -> ${mb(after)} MB; ${edits} references rewritten`
);
if (unresolved.length) {
  console.log("References to unconverted assets:");
  for (const u of unresolved) console.log("  " + u);
}
if (!WRITE) console.log("Dry run. Re-run with --write to apply.");
