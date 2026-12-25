/**
 * Renders the dark still looks with real light transport (path tracing).
 *
 *   node scripts/home-video/looks/render.mjs <outDir> <look> <wide|tall> [samples]
 *
 * SCALE=0.3 makes a small, quick picture. Needs Google Chrome with WebGPU and
 * these packages, which are not part of the website, in the folder PATHTRACER:
 *   npm install three-gpu-pathtracer@0.0.31 three-mesh-bvh@0.10.1 oidn-webgpu@0.7.1 oidn-weights@2.3.0-1
 * Writes <look>-<frame>.f32 (linear light, for grade.py) in outDir.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const [outArg, look, frame = "wide", samples = "200"] = process.argv.slice(2);
const out = path.resolve(outArg);
mkdirSync(out, { recursive: true });
const pt = path.join(path.resolve(process.env.PATHTRACER), "node_modules").replaceAll("\\", "/");
const scale = Number(process.env.SCALE || 1);
const [w, h] = { wide: [1920, 1010], tall: [900, 1380] }[frame].map((n) => 2 * Math.round((n * scale) / 2));
const chrome =
  process.env.CHROME ||
  ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(existsSync);

let finish;
const done = new Promise((r) => {
  finish = r;
});
const receiver = {
  name: "looks-receiver",
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.method !== "POST" || !req.url.startsWith("/__")) return next();
      const parts = [];
      for await (const c of req) parts.push(c);
      const data = Buffer.concat(parts);
      if (req.url === "/__log") console.log(data.toString());
      else if (req.url === "/__raw") writeFileSync(path.join(out, `${look}-${frame}.f32`), data);
      else if (req.url === "/__done") finish(data.toString());
      res.end("ok");
      return undefined;
    });
  },
};
const from = (name) => ({ find: new RegExp(`^${name}`), replacement: `${pt}/${name}` });
const server = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  plugins: [receiver],
  resolve: { dedupe: ["three"], alias: [from("three-gpu-pathtracer"), from("oidn-webgpu"), from("oidn-weights"), { find: /^three$/, replacement: `${root.replaceAll("\\", "/")}/node_modules/three/build/three.module.js` }, { find: /^three\/webgpu$/, replacement: `${root.replaceAll("\\", "/")}/node_modules/three/build/three.webgpu.js` }, { find: /^three\/tsl$/, replacement: `${root.replaceAll("\\", "/")}/node_modules/three/build/three.tsl.js` }, { find: /^three\/(examples\/.*)$/, replacement: `${root.replaceAll("\\", "/")}/node_modules/three/$1` }] },
  optimizeDeps: { noDiscovery: true },
  server: { port: 5197, host: "127.0.0.1", hmr: false, fs: { strict: false } },
});
await server.listen();
const { port } = server.httpServer.address();
const profile = mkdtempSync(path.join(tmpdir(), "looks-"));
const url = `http://127.0.0.1:${port}/scripts/home-video/looks/index.html?look=${look}&w=${w}&h=${h}&n=${samples}`;
const browser = spawn(chrome, ["--headless=new", "--no-first-run", "--enable-gpu", "--enable-unsafe-webgpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", `--user-data-dir=${profile}`, url], { stdio: "ignore" });
const error = await done;
browser.kill();
await server.close();
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
} catch {
  // Chrome can hold its profile a moment longer; the temp folder is harmless.
}
if (error) console.error(error);
else console.log(`Done: ${look} ${frame} ${w}x${h}`);
process.exit(error ? 1 : 0);
