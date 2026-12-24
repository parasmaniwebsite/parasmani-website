/* Page side of render.mjs. ?mode=play previews in a browser; ?mode=sheet
   posts a few stills; ?mode=render posts every frame in order. */
import { createHomeVideo, DURATION } from "./scene.js";

const q = new URLSearchParams(location.search);
const W = Number(q.get("w") || 1440);
const H = Number(q.get("h") || 564);
const FPS = Number(q.get("fps") || 60);
const SS = Number(q.get("ss") || 2); // supersampling

const video = await createHomeVideo(W * SS, H * SS);
const out = document.createElement("canvas");
out.width = W;
out.height = H;
const ctx = out.getContext("2d", { alpha: false });
ctx.imageSmoothingQuality = "high";
document.body.append(out);

const draw = (t) => {
  video.renderAt(t);
  ctx.drawImage(video.canvas, 0, 0, W, H);
};
const post = async (path) => {
  const blob = await new Promise((r) => out.toBlob(r, "image/png"));
  await fetch(path, { method: "POST", body: blob });
};

try {
  if (q.get("mode") === "render") {
    const n = Math.round(DURATION * FPS);
    for (let i = 0; i < n; i += 1) {
      draw(i / FPS);
      await post("/__frame");
    }
    await fetch("/__done", { method: "POST" });
  } else if (q.get("mode") === "sheet") {
    for (const t of q.get("t").split(",")) {
      draw(Number(t));
      await post(`/__still?t=${t}`);
    }
    await fetch("/__done", { method: "POST" });
  } else {
    const t0 = performance.now();
    const loop = () => {
      draw(((performance.now() - t0) / 1000) % DURATION);
      requestAnimationFrame(loop);
    };
    loop();
  }
} catch (e) {
  await fetch("/__done", { method: "POST", body: String(e.stack || e) });
}
