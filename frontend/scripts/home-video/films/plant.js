/**
 * Film "Your plant": photos of the plant, each coming very slowly closer, one
 * melting into the next, then the logo. Flat pictures, so it draws on a plain
 * canvas and does not use the 3D studio.
 */
import hot from "../../../src/assets/about/machinery/machinary/Mask group 9.webp";
import bench from "../../../src/assets/about/machinery/machinary/Mask group.webp";
import team from "../../../src/assets/about/machinery/machinary/Mask group-6.webp";
import stock from "../../../src/assets/Built/build3.webp";
import logoUrl from "../logo.png";
import { inOut, lerp, out3, seg } from "../studio.js";

export const DURATION = 8;
export const flat = true;

/* at: the point the picture closes in on, as shares of its width and height.
   area: the part of the file to use [left, top, right, bottom]; it leaves out
   the rounded corners of some files and the mark in the corner of another. */
const CUT = [0.012, 0.03, 0.988, 0.97];
const SHOTS = [
  { src: hot, at: [0.5, 0.42], phone: [0.42, 0.45], area: CUT },
  { src: bench, at: [0.52, 0.5], phone: [0.51, 0.5], area: CUT },
  { src: team, at: [0.5, 0.45], phone: [0.51, 0.45], area: CUT },
  { src: stock, at: [0.5, 0.86], phone: [0.42, 0.9], area: [0, 0.2, 1, 0.915] },
];
const EACH = 1.65;
const MELT = 0.6;
const LAST = SHOTS.length * EACH;

const load = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

export async function makeFilm(w, h) {
  const tall = w / h < 1.3;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  const pictures = await Promise.all(SHOTS.map((s) => load(s.src)));
  const logo = await load(logoUrl);
  const edge = Math.round(w * (tall ? 0.022 : 0.011)); // white all round it
  const [bw, bh] = [w - 2 * edge, h - 2 * edge];
  const ratio = logo.naturalHeight / logo.naturalWidth;
  const logoW = Math.min(w * 0.9, (h * 0.86) / ratio);

  const photo = (i, t) => {
    const { at, phone, area } = SHOTS[i];
    const img = pictures[i];
    const [l, u, r, d] = [area[0] * img.naturalWidth, area[1] * img.naturalHeight, area[2] * img.naturalWidth, area[3] * img.naturalHeight];
    const start = i * EACH - MELT;
    const zoom = lerp(1, 1.07, (t - start) / (EACH + 2 * MELT));
    const sw = Math.min(r - l, ((d - u) * bw) / bh) / zoom;
    const sh = (sw * bh) / bw;
    const [x, y] = tall ? phone : at;
    const sx = l + (r - l - sw) * x;
    const sy = u + (d - u - sh) * y;
    // The whole picture is moved, not a cut-out of it: that moves smoothly.
    const k = bw / sw;
    c.drawImage(img, edge - sx * k, edge - sy * k, img.naturalWidth * k, img.naturalHeight * k);
  };

  const render = (t) => {
    c.globalAlpha = 1;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
    c.imageSmoothingQuality = "high";
    const gone = inOut(seg(t, LAST - MELT, LAST));
    if (gone < 1) {
      c.save();
      c.beginPath();
      c.roundRect(edge, edge, bw, bh, w * (tall ? 0.03 : 0.0155));
      c.clip();
      SHOTS.forEach((_, i) => {
        const e = i ? inOut(seg(t, i * EACH - MELT, i * EACH)) : 1;
        if (e <= 0 || t > (i + 1) * EACH + 0.01) return;
        c.globalAlpha = e;
        photo(i, t);
      });
      c.globalAlpha = gone;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
    const e = inOut(seg(t, LAST - 0.15, LAST + 0.75));
    if (e > 0) {
      const s = logoW * lerp(0.965, 1, out3(seg(t, LAST - 0.15, 7.8)));
      c.globalAlpha = e;
      c.drawImage(logo, (w - s) / 2, (h - s * ratio) / 2, s, s * ratio);
    }
  };
  return { canvas, render };
}
