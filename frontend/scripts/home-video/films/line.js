/**
 * Film "One tube": the logo is a bent tube, so one tube bends into it.
 *
 *   a straight tube, open end to the camera -> it folds like a spring into a run of U-bends
 *   -> the bends move along it until it is the outline of the PT mark -> the
 *   inside of the mark and the name take their places
 *
 * The tube is a list of headings along its length. Turning one shape into
 * another only moves the headings, so it always bends like a real tube and
 * never stretches; it does get longer as the camera backs away.
 * Units: tube radii.
 */
import * as THREE from "three";
import { arrive, buildSweptTube, clamp, inOut, lerp, out3, seg, track } from "../studio.js";

export const DURATION = 8;

const FOLD = [1.15, 2.75];
const DRAW = [3.35, 4.95];
const PULL = [4.75, 5.75]; // back to where the whole logo fits
const FILL = 5.05; // the inside of the mark comes in from here
const NAME = 5.4; // and the name from here
const FLAT = [6.65, 7.15]; // copper turns into the printed logo

const N = 1600; // points along the tube
const HALF = Math.PI / 2;

/* ---------- Shapes, as headings ----------
   From runs [length, turn]: turn 0 is straight, otherwise an arc through that
   angle. */
const headings = (runs, start) => {
  const total = runs.reduce((s, [l]) => s + l, 0);
  const out = new Float32Array(N + 1);
  let i = 0;
  let from = 0;
  let h = start;
  runs.forEach(([l, turn], n) => {
    while (i <= N && ((i / N) * total <= from + l || n === runs.length - 1)) {
      out[i] = h + turn * clamp(((i / N) * total - from) / l, 0, 1);
      i += 1;
    }
    from += l;
    h += turn;
  });
  return { h: out, len: total };
};

/* The outline of the mark, measured off logo.png (its pixels, y down), along
   the middle of its line. Starts half way down the left of the stem. */
const PX = 7.25; // half the line's width: one tube radius
const LOGO = { w: 1175, h: 596 };
const CORNER = 12;
const outline = () => {
  const q = (HALF * CORNER) / PX;
  const line = (l, corners) => [(l - corners * CORNER) / PX, 0];
  const left = [q, HALF];
  const right = [q, -HALF];
  const round = (r) => [(Math.PI * r) / PX, Math.PI];
  return headings(
    [
      line(340.2 - 245, 0),
      round(43.75),
      line(340.2 - 198.5, 1),
      right,
      line(656 - 613, 1),
      round(92.5),
      line(656 - 525.5, 1),
      left,
      line(60 - 13.5, 2),
      right,
      line(525.5 - 470, 1),
      round(45.5),
      line(525.5 - 470, 1),
      right,
      line(245 - 151, 1),
    ],
    -HALF,
  );
};
const START_AT = new THREE.Vector3((525.5 - LOGO.w / 2) / PX, (LOGO.h / 2 - 245) / PX, 0);

export function makeFilm({ tall, DIST, maxAniso, stage, film, hang, eye, light, logo, logoW, run }) {
  const room = stage();
  const tube = buildSweptTube(maxAniso, { segs: N, prints: [0.5], caps: false });
  room.add(tube.group);

  const mark = outline();
  const START = tall ? 17 : 21;
  /* A run of U-bends: upright passes side by side, so it stays as wide as the
     frame while it folds. fold(i) is how far pass i has come upright. */
  const PASSES = tall ? 5 : 9;
  const PASS = tall ? 13 : 8.5;
  const BEND = Math.PI * 2.35;
  const foldLen = PASSES * PASS + (PASSES - 1) * BEND;
  const folded = (u, fold) => {
    const s = u * foldLen;
    const way = (i) => (i % 2 ? HALF : -HALF) * fold(i);
    const i = Math.min(PASSES - 1, Math.floor(s / (PASS + BEND)));
    const into = clamp((s - i * (PASS + BEND) - PASS) / BEND, 0, 1);
    return i === PASSES - 1 ? way(i) : lerp(way(i), way(i + 1), into);
  };

  const xs = new Float32Array(N + 1);
  const ys = new Float32Array(N + 1);
  const zs = new Float32Array(N + 1);
  const hs = new Float32Array(N + 1);
  const middle = { x: 0, y: 0 };
  // Lays the tube: k folds it, d draws the mark. Returns a path for the tube.
  const lay = (k, d, R) => {
    const fold = (i) => inOut(clamp(k * 1.45 - (0.45 * i) / (PASSES - 1), 0, 1));
    const len = Math.exp(lerp(lerp(Math.log(START), Math.log(foldLen), k), Math.log(mark.len), d));
    const step = len / N;
    // On the way to the mark the tube lies along the frame, and only stands
    // up at the end.
    const lie = -HALF * d * (1 - inOut(seg(d, 0.5, 1)));
    let x = 0;
    let y = 0;
    let mx = 0;
    let my = 0;
    for (let i = 0; i <= N; i += 1) {
      const u = i / N;
      const h = lerp(folded(u, fold), mark.h[i], d) + lie;
      if (i) {
        const m = (h + hs[i - 1]) / 2;
        x += Math.cos(m) * step;
        y += Math.sin(m) * step;
      }
      hs[i] = h;
      xs[i] = x;
      ys[i] = y;
      // A slight helix on the way, so the tube passes itself, not through itself.
      zs[i] = (u - 0.5) * 16 * Math.sin(Math.PI * d);
      mx += x;
      my += y;
    }
    const dx = d < 1 ? middle.x - mx / (N + 1) : START_AT.x;
    const dy = d < 1 ? middle.y - my / (N + 1) : START_AT.y;
    for (let i = 0; i <= N; i += 1) {
      xs[i] += dx;
      ys[i] += dy;
    }
    const slope = (16 * Math.sin(Math.PI * d)) / len;
    const n = Math.hypot(1, slope);
    const at = (u) => {
      const f = clamp(u, 0, 1) * N;
      const i = Math.min(N - 1, Math.floor(f));
      const w = f - i;
      const h = lerp(hs[i], hs[i + 1], w);
      return { x: lerp(xs[i], xs[i + 1], w), y: lerp(ys[i], ys[i + 1], w), z: lerp(zs[i], zs[i + 1], w), tx: Math.cos(h) / n, ty: Math.sin(h) / n, tz: slope / n };
    };
    return { at, R, len };
  };
  // Where the finished mark's middle is, so the tube arrives in its place.
  lay(1, 1, 1);
  middle.x = xs.reduce((a, b) => a + b, 0) / (N + 1);
  middle.y = ys.reduce((a, b) => a + b, 0) / (N + 1);

  /* The rest of the logo, in the same units and place. */
  const size = LOGO.w / PX;
  const whole = new THREE.Group();
  whole.scale.setScalar(size);
  whole.add(logo.flat);
  const { inner, letters } = logo.pieces(); // the outline is the tube
  const rest = new THREE.Group();
  [...inner, ...letters].forEach((p) => rest.add(p.group));
  whole.add(rest);
  room.add(whole);

  const look = track([
    [0, -0.7, -0.1, tall ? -0.42 : -0.03],
    [1.2, -0.4, -0.08, tall ? -0.3 : -0.02],
    [2.7, 0.14, -0.16, 0],
    [3.5, 0.32, -0.12, 0],
    [4.5, -0.25, -0.1, 0],
    [5.3, 0, 0, 0],
  ]);
  const home = new THREE.Vector3(0, 0, (DIST * size) / logoW);
  const level = new THREE.Quaternion();

  const pose = (t) => {
    light(lerp(-0.55, -1.05, inOut(seg(t, 0, 4))), 0);
    const paint = inOut(seg(t, ...FLAT));
    const k = seg(t, ...FOLD);
    const d = inOut(seg(t, ...DRAW));

    tube.group.visible = paint < 1;
    const path = lay(k, d, 1 - 0.12 * paint);
    if (tube.group.visible) tube.set(path, { letters: lerp(tall ? 0.15 : 0.18, 0.24, k), show: () => 1 - seg(k, 0.55, 0.9) });
    film(room, tube.points(path, 200), 1.05, look(t), 0.93);
    const pull = inOut(seg(t, ...PULL));
    if (pull > 0) {
      eye.position.lerp(home, pull);
      eye.quaternion.slerp(level, pull);
      hang(room);
    }

    rest.visible = paint < 1;
    inner.forEach((p, i) => arrive(p, out3(seg(t, FILL + i * 0.08, FILL + i * 0.08 + 0.7)), -2.4));
    letters.forEach((p, i) => arrive(p, out3(seg(t, NAME + i * 0.05, NAME + i * 0.05 + 0.65)), -1.6));
    logo.flat.visible = paint > 0;
    logo.flat.material.opacity = paint;
  };
  return run(pose);
}
