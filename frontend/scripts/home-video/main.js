/* Page side of render.mjs: draws frames and posts them back as PNG. */
import { createStudio } from "./studio.js";
import * as wall from "./films/wall.js";
import * as orbit from "./films/orbit.js";
import * as line from "./films/line.js";
import * as calm from "./films/calm.js";
import * as plant from "./films/plant.js";
import * as unroll from "./films/unroll.js";
import * as first from "./films/first.js";
import * as zoom from "./films/zoom.js";
import * as glide from "./films/glide.js";
import * as navlogo from "./films/navlogo.js";

const q = new URLSearchParams(location.search);
const { makeFilm, DURATION, flat, studio } = { wall, orbit, line, calm, plant, unroll, first, zoom, glide, navlogo }[q.get("film")];
const num = (k, d) => Number(q.get(k) || d);
const FPS = num("fps", 60);
const SHUTTER = 0.2 / FPS; // short, so moving products stay sharp

const post = async (canvas, path) => {
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  await fetch(path, { method: "POST", body: blob });
};

try {
  const size = [num("w", 1280), num("h", 492)];
  const video = flat ? await makeFilm(...size, num("n", 16)) : makeFilm(await createStudio(...size, { samples: num("n", 16), ...studio?.(size[0] / size[1] < 1.3) }));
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
