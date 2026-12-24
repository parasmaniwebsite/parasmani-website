/* Page side of render.mjs: draws frames and posts them back as PNG. */
import { createHomeVideo, DURATION } from "./scene.js";

const q = new URLSearchParams(location.search);
const num = (k, d) => Number(q.get(k) || d);
const FPS = num("fps", 60);
const SHUTTER = 0.2 / FPS; // short, so moving products stay sharp

const post = async (canvas, path) => {
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  await fetch(path, { method: "POST", body: blob });
};

try {
  const video = await createHomeVideo(num("w", 1280), num("h", 492), { samples: num("n", 16) });
  document.body.append(video.canvas);
  if (q.get("mode") === "render") {
    const frames = Math.round(DURATION * FPS);
    for (let i = 0; i < frames; i += 1) {
      video.render(i / FPS, SHUTTER);
      await post(video.canvas, "/__frame");
    }
  } else {
    for (const t of q.get("t").split(",")) {
      video.render(Number(t), SHUTTER);
      await post(video.canvas, `/__still?t=${t}`);
    }
  }
  await fetch("/__done", { method: "POST" });
} catch (e) {
  await fetch("/__done", { method: "POST", body: String(e.stack || e) });
}
