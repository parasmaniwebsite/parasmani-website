/**
 * Renders the home page hero video from the 3D models.
 *
 *   node scripts/home-video/render.mjs stills <outDir> [t,t,t]
 *   node scripts/home-video/render.mjs video  <outDir>
 *
 * Needs Google Chrome (set CHROME to its path if it is not found) and ffmpeg
 * (set FFMPEG, or have it on PATH). Writes copper-product-range.mp4,
 * copper-product-range-mobile.mp4 and copper-product-range-poster.jpg; copy
 * them to public/videos to use them.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [mode = "stills", outArg = "home-video-out", times = "0,1,2.6,3.2,3.8,5,6,6.4,7.5,8.5,9.5,10.4"] = process.argv.slice(2);
const out = path.resolve(outArg);
mkdirSync(out, { recursive: true });
const W = 2880;
const H = 1128;
const FPS = 60;
const chrome =
  process.env.CHROME ||
  ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(existsSync);
const ffmpeg = process.env.FFMPEG || "ffmpeg";

let enc = null;
if (mode === "video") {
  const x264 = ["-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", "-an"];
  const toYuv = "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p";
  enc = spawn(
    ffmpeg,
    ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "png", "-framerate", String(FPS), "-i", "-",
      "-filter_complex", `[0:v]split=2[a][b];[a]${toYuv}[d];[b]scale=1600:626:flags=lanczos,${toYuv}[m]`,
      "-map", "[d]", ...x264, "-crf", "21", path.join(out, "copper-product-range.mp4"),
      "-map", "[m]", ...x264, "-crf", "25", path.join(out, "copper-product-range-mobile.mp4")],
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
        writeFileSync(path.join(out, `still-${Number(req.url.split("t=")[1]).toFixed(2).padStart(5, "0")}.png`), data);
      } else if (req.url === "/__done") finish(data.toString());
      res.end("ok");
      return undefined;
    });
  },
};
const server = await createServer({ root, logLevel: "error", plugins: [receiver], server: { port: 5199, host: "127.0.0.1", hmr: false } });
await server.listen();
const { port } = server.httpServer.address();
const profile = mkdtempSync(path.join(tmpdir(), "home-video-"));
const size = mode === "video" ? `mode=render&w=${W}&h=${H}&fps=${FPS}` : `mode=sheet&w=1440&h=564&t=${times}`;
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
