/**
 * Renders a home page film from the 3D models.
 *
 *   node scripts/home-video/render.mjs stills <outDir> <film> <wide|tall> [t,t,t]
 *   node scripts/home-video/render.mjs video  <outDir> <film> <wide|tall>
 *
 * film is wall, orbit, line, calm, plant, unroll, first, zoom or glide (films/). wide is the desktop video, tall the
 * phone one. SCALE=0.4 makes small, quick stills; CRF sets the video quality.
 * Needs Google Chrome (set
 * CHROME to its path if it is not found) and ffmpeg (set FFMPEG, or have it on
 * PATH). Copy the results to public/videos to use them.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [mode = "stills", outArg = "home-video-out", film = "wall", frame = "wide", times = "0,1,2,3,4,5,6,7,8"] = process.argv.slice(2);
const out = path.resolve(outArg);
mkdirSync(out, { recursive: true });
const SIZES = {
  unroll: { wide: [1920, 1010], tall: [900, 1380] }, // fills the first screen
  zoom: { wide: [2520, 870], tall: [900, 1330] }, // so does this
  glide: { wide: [2520, 870], tall: [900, 1330] }, // and this
  first: { wide: [2240, 878], tall: [1080, 760] },
  navlogo: { wide: [384, 144], tall: [384, 144] }, // the menu bar logo: see logo-moving.py
}[film] || { wide: [2080, 800], tall: [1080, 940] };
const FORMATS = {
  wide: { w: SIZES.wide[0], h: SIZES.wide[1], file: `${film}.mp4` },
  tall: { w: SIZES.tall[0], h: SIZES.tall[1], file: `${film}-mobile.mp4` },
};
const SCALE = Number(process.env.SCALE || 1);
// As sharp as each film can be within about 1.7 MB (wide) and 1.4 MB (tall).
const CRF = { wall: { wide: 26, tall: 26 }, orbit: { wide: 24, tall: 25 }, line: { wide: 22, tall: 23 }, calm: { wide: 20, tall: 20 }, plant: { wide: 28, tall: 28 }, unroll: { wide: 23, tall: 24 }, first: { wide: 23, tall: 24 }, zoom: { wide: 25, tall: 26 }, glide: { wide: 25, tall: 28 }, navlogo: { wide: 20, tall: 20 } };
const { file } = FORMATS[frame];
const [w, h] = [FORMATS[frame].w, FORMATS[frame].h].map((n) => 2 * Math.round((n * SCALE) / 2));
const crf = process.env.CRF || CRF[film][frame];
const FPS = 60;
const SAMPLES = Number(process.env.SAMPLES || 12);
const chrome =
  process.env.CHROME ||
  ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(existsSync);
const ffmpeg = process.env.FFMPEG || "ffmpeg";

let enc = null;
if (mode === "video") {
  enc = spawn(
    ffmpeg,
    ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "png", "-framerate", String(FPS), "-i", "-",
      "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
      "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-pix_fmt", "yuv420p",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
      "-movflags", "+faststart", "-an", path.join(out, file)],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
}

const body = async (req) => {
  const parts = [];
  for await (const c of req) parts.push(c);
  return Buffer.concat(parts);
};
let finish;
const done = new Promise((r) => {
  finish = r;
});
let frames = 0;
const receiver = {
  name: "home-video-receiver",
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.method !== "POST" || !req.url.startsWith("/__")) return next();
      const data = await body(req);
      if (req.url === "/__frame") {
        frames += 1;
        if (!enc.stdin.write(data)) await new Promise((r) => enc.stdin.once("drain", r));
        if (frames % 60 === 0) console.log(`${frames} frames`);
      } else if (req.url.startsWith("/__still")) {
        writeFileSync(path.join(out, `still-${Number(req.url.split("t=")[1]).toFixed(Number(process.env.DIGITS || 2)).padStart(5, "0")}.png`), data);
      } else if (req.url === "/__done") finish(data.toString());
      res.end("ok");
      return undefined;
    });
  },
};
const server = await createServer({ root, logLevel: "error", plugins: [receiver], server: { port: frame === "wide" ? 5199 : 5198, host: "127.0.0.1", hmr: false } });
await server.listen();
const { port } = server.httpServer.address();
const profile = mkdtempSync(path.join(tmpdir(), "home-video-"));
const size =
  mode === "video"
    ? `film=${film}&mode=render&w=${w}&h=${h}&fps=${FPS}&n=${SAMPLES}`
    : `film=${film}&mode=sheet&w=${w}&h=${h}&n=${SAMPLES}&t=${times}`;
const browser = spawn(chrome, ["--headless=new", "--no-first-run", "--enable-gpu", `--user-data-dir=${profile}`, `http://127.0.0.1:${port}/scripts/home-video/index.html?${size}`], { stdio: "ignore" });
const error = await done;
browser.kill();
await server.close();
if (enc) {
  enc.stdin.end();
  await new Promise((r) => enc.on("close", r));
}
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
} catch {
  // Chrome can hold its profile a moment longer; the temp folder is harmless.
}
if (error) {
  console.error(error);
  process.exit(1);
}
console.log(mode === "video" ? `Done: ${frames} frames` : "Done: stills");
process.exit(0);
