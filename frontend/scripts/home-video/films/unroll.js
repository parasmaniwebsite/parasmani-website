/**
 * Film "Coil to logo". One tube all the way through:
 *
 *   a soft coil with its yellow caps, seen from the front -> it rolls away to
 *   the right and leaves one straight tube from edge to edge -> the camera backs
 *   away until the whole tube shows, a yellow cap on each end -> cutting wheels
 *   cut it into five, the caps come off -> each piece becomes a fitting -> the same five pieces bend into the
 *   outline of the PT mark, and the rest of the logo takes its place
 *
 * Units: tube radii.
 */
import * as THREE from "three";
import { FINISHES, buildCap, placeCap } from "../../../src/components/product3d/copperScene.js";
import { printBand } from "../../../src/components/product3d/fittingsScene.js";
import { TAU, arrive, buildSweptTube, clamp, inOut, lerp, out3, seg, solidInk, tubeMats } from "../studio.js";

export const DURATION = 11.6;
export const studio = (tall) => ({ lift: tall ? 0.2 : 0.14 });

const ROLL = [0.2, 3.7];
const WHOLE = [3.75, 4.75]; // back until the whole tube shows, cap to cap
const CUT = [5.35, 6.05]; // the wheels go down through the tube and up again
const PART = [5.75, 6.5]; // the pieces draw apart
const UNCAP = [5.85, 6.55]; // the caps come off
const FORM = [6.2, 7.6]; // the pieces become fittings
const MERGE = [8.4, 9.9]; // the fittings become the outline of the mark
const FILL = 9.65;
const NAME = 9.9;
const FLAT = [10.6, 11.1]; // copper turns into the printed logo

const HALF = Math.PI / 2;

/* ---------- The coil, rolling out ----------
   A flat spiral standing on the line y = 0. What has rolled off lies straight
   along that line, so no length is lost or gained on the way. */
const PITCH = 2.06;
const HOLE = 9.5;
const LENGTH = 700;
const GAP = 28; // from one name to the next
const HERE = GAP * 2.5; // the name the camera stops at
const FAR = HERE + 58;
const turnAt = (s) => ((Math.sqrt(HOLE * HOLE + (PITCH * s) / Math.PI) - HOLE) * TAU) / PITCH;
const radiusAt = (s) => HOLE + (PITCH * turnAt(s)) / TAU;
const rolling = (laid) => {
  const whole = turnAt(LENGTH - laid);
  const R = radiusAt(LENGTH - laid);
  const at = (u) => {
    const s = u * LENGTH;
    if (s <= laid) return { x: s, y: 0, tx: 1, ty: 0, inner: 0, outer: 0 };
    const turn = turnAt(LENGTH - s);
    const r = HOLE + (PITCH * turn) / TAU;
    const a = whole - turn - HALF;
    const k = PITCH / TAU / r;
    const n = Math.hypot(1, k);
    return {
      x: laid + r * Math.cos(a),
      y: R + r * Math.sin(a),
      tx: (-Math.sin(a) - k * Math.cos(a)) / n,
      ty: (Math.cos(a) - k * Math.sin(a)) / n,
      // Whether a turn lies against it on either side.
      inner: seg(turn, TAU, TAU + 0.3),
      outer: seg(whole - turn, TAU - 0.3, TAU),
    };
  };
  return { at, R: 1, len: LENGTH };
};
/* Turns that touch shut some light out between them. */
const shade = (col, k, q, up, out) => {
  const shut = up > 0 ? q.inner : q.outer;
  const f = shut ? lerp(1, 0.55 + 0.45 * inOut(clamp(out * 1.15, 0, 1)), shut) : 1;
  col[k] = f;
  col[k + 1] = f ** 1.2;
  col[k + 2] = f ** 1.4;
};

/* ---------- Pieces, as headings along their length ---------- */
const N = 200;
const headings = (runs, start = 0, n = N) => {
  const total = runs.reduce((s, [l]) => s + l, 0);
  const h = new Float32Array(n + 1);
  for (let i = 0; i <= n; i += 1) {
    let s = (i / n) * total;
    h[i] = start;
    for (const [l, turn] of runs) {
      h[i] += turn * clamp(s / l, 0, 1);
      s -= l;
      if (s <= 0) break;
    }
  }
  return { h, len: total };
};
// The line itself, middle at the origin.
const walk = ({ h, len }) => {
  const n = h.length - 1;
  const pts = [new THREE.Vector2()];
  const mid = new THREE.Vector2();
  for (let i = 1; i <= n; i += 1) {
    const m = (h[i] + h[i - 1]) / 2;
    pts.push(new THREE.Vector2(Math.cos(m), Math.sin(m)).multiplyScalar(len / n).add(pts[i - 1]));
    mid.add(pts[i]);
  }
  mid.divideScalar(n + 1);
  pts.forEach((p) => p.sub(mid));
  return { pts, mid };
};

/* The five fittings, with the site's proportions: sockets D deep. */
const D = 1.5;
const LEG = D + 0.5;
const FITTINGS = [
  { ...headings([[D, 0], [1.6 * HALF, HALF], [D, 0]], 0), names: [[0.5, 0]] },
  { ...headings([[D, 0], [1.6 * HALF * 0.5, HALF / 2], [D, 0]], HALF / 2), names: [[0.5, 0]] },
  { ...headings([[2 * D + 2.4, 0]], 0), names: [[0.5, 0]], tee: true },
  { ...headings([[2 * D + 0.24, 0]], 0), names: [[0.5, 0]], groove: true },
  { ...headings([[LEG, 0], [1.9 * Math.PI, -Math.PI], [LEG, 0]], HALF), names: [[0.5, 0]] },
];

/* The outline of the mark, measured off logo.png (its pixels, y down), along
   the middle of its line. Starts half way down the left of the stem. */
const PX = 7.25; // half the line's width: one tube radius
const LOGO = { w: 1175, h: 596 };
const CORNER = 12;
const FINE = 4000;
const outline = () => {
  const q = (HALF * CORNER) / PX;
  const line = (l, corners) => [(l - corners * CORNER) / PX, 0];
  const left = [q, HALF];
  const right = [q, -HALF];
  const round = (r) => [(Math.PI * r) / PX, Math.PI];
  return headings(
    [
      line(340.2 - 245, 0), round(43.75), line(340.2 - 198.5, 1), right, line(656 - 613, 1), round(92.5), line(656 - 525.5, 1), left,
      line(60 - 13.5, 2), right, line(525.5 - 470, 1), round(45.5), line(525.5 - 470, 1), right, line(245 - 151, 1),
    ],
    -HALF,
    FINE,
  );
};
const START_AT = new THREE.Vector2((525.5 - LOGO.w / 2) / PX, (LOGO.h / 2 - 245) / PX);

export function makeFilm({ tall, half, aspect, maxAniso, stage, hang, eye, light, logo, run }) {
  const mats = tubeMats(maxAniso);
  const names = Array.from({ length: Math.floor(LENGTH / GAP) }, (_, i) => ((i + 0.5) * GAP) / LENGTH);
  const roll = stage();
  const coil = buildSweptTube(maxAniso, { segs: 1500, prints: names, printSegs: 60, caps: ["pu", "pu"], mats, shade });
  roll.add(coil.group);

  /* ---------- Pieces ----------
     The middle one is long enough for the whole name, so no cut goes through
     it. */
  const CUTS = tall ? [3.7, 3.7, 11.4, 3.7, 3.7] : [5.6, 5.6, 12.4, 5.6, 5.6];
  const TUBE = CUTS.reduce((a, b) => a + b, 0);
  const starts = CUTS.map((_, i) => CUTS.slice(0, i).reduce((a, b) => a + b, 0) - TUBE / 2);
  const room = stage();
  const mark = outline();
  const all = walk(mark);
  const first = all.pts[0].clone();
  const place = (p) => p.clone().sub(first).add(START_AT);
  // Which stretch of the outline each piece becomes, and which way round.
  const cuts = [0, 0.2, 0.4, 0.62, 0.8, 1];
  const part = (i) => {
    const h = new Float32Array(N + 1);
    const mid = new THREE.Vector2();
    for (let j = 0; j <= N; j += 1) {
      const f = lerp(cuts[i], cuts[i + 1], j / N) * FINE;
      const a = Math.min(FINE - 1, Math.floor(f));
      h[j] = lerp(mark.h[a], mark.h[a + 1], f - a);
      mid.add(place(all.pts[a].clone().lerp(all.pts[a + 1], f - a)));
    }
    return { h, len: mark.len * (cuts[i + 1] - cuts[i]), mid: mid.divideScalar(N + 1) };
  };
  const TARGET = [3, 4, 2, 1, 0];
  const mean = (h) => h.reduce((a, b) => a + b, 0) / h.length;
  // Where the fittings stand: in a row, or on a phone two, one, two.
  const SLOTS = tall
    ? [[-5, 5.7], [5, 5.7], [0, 0], [-5, -5.9], [5, -5.9]]
    : [[-16.6, 0], [-9, 0], [0, 0], [8.6, 0], [16.4, 0]];
  const pieces = FITTINGS.map((f, i) => {
    const group = new THREE.Group();
    room.add(group);
    const tube = buildSweptTube(maxAniso, { segs: N, prints: i === 2 ? [0.5] : [], caps: false, mats });
    group.add(tube.group);
    const to = part(TARGET[i]);
    // The shortest way round to it.
    const spin = Math.round((mean(f.h) - mean(to.h)) / TAU) * TAU;
    to.h = to.h.map((h) => h + spin);
    const branch = f.tee ? buildSweptTube(maxAniso, { segs: 60, prints: [], caps: false, mats }) : null;
    if (branch) group.add(branch.group);
    const { pts } = walk(f);
    const bands = [];
    const band = (at, len, s) => {
      const line = { length: len, at };
      const m = printBand(line, s, 1.11, 0.25, maxAniso);
      solidInk(m.material);
      group.add(m);
      bands.push(m);
    };
    const along = (s) => {
      const g = clamp(s / f.len, 0, 1) * N;
      const a = Math.min(N - 1, Math.floor(g));
      const p = pts[a].clone().lerp(pts[a + 1], g - a);
      return { x: p.x, y: p.y, h: lerp(f.h[a], f.h[a + 1], g - a) };
    };
    band(along, f.len, D * 0.5);
    band(along, f.len, f.len - D * 0.5);
    if (branch) band((s) => ({ x: 0, y: s, h: HALF }), 2.7, 2.7 - D * 0.5);
    return { ...f, i, cut: CUTS[i], from: starts[i] + CUTS[i] / 2, group, tube, to, branch, bands };
  });

  const swell = (p, k) => (u) => {
    if (k <= 0) return 1;
    const s = Math.min(u, 1 - u) * p.len;
    let r = 0.11 * (1 - inOut(seg(s, D, D + 0.22))) - 0.025 * (1 - seg(s, 0, 0.05));
    if (p.groove) r = 0.11 - 0.025 * (1 - seg(s, 0, 0.05)) - 0.05 * inOut(seg(s, p.len / 2 - 0.14, p.len / 2));
    return 1 + r * k;
  };
  const h = new Float32Array(N + 1);
  const pose1 = (p, form, merge) => {
    const len = merge > 0 ? Math.exp(lerp(Math.log(p.len), Math.log(p.to.len), merge)) : lerp(p.cut, p.len, form);
    for (let j = 0; j <= N; j += 1) h[j] = merge > 0 ? lerp(p.h[j], p.to.h[j], merge) : p.h[j] * form;
    const { pts } = walk({ h, len });
    const at = (u) => {
      const g = clamp(u, 0, 1) * N;
      const a = Math.min(N - 1, Math.floor(g));
      const w = g - a;
      const d = lerp(h[a], h[a + 1], w);
      return { x: lerp(pts[a].x, pts[a + 1].x, w), y: lerp(pts[a].y, pts[a + 1].y, w), tx: Math.cos(d), ty: Math.sin(d) };
    };
    const socket = form * (1 - inOut(seg(merge, 0, 0.45)));
    const path = { at, R: 1, len };
    if (socket > 0) path.swell = swell(p, socket);
    return { path, socket };
  };

  /* ---------- Cutting wheels ---------- */
  const steel = new THREE.MeshStandardMaterial({ color: "#b9bfc8", metalness: 1, roughness: 0.34 });
  const wheelR = 3.6;
  const wheel = () => {
    const g = new THREE.Group();
    // Ground steel: fine rings, which spread the light into a fan.
    const face = Array.from({ length: 121 }, (_, i) => [(i / 120) * (wheelR - 0.7), 0.16 + (i % 2) * 0.006]);
    const edge = [[wheelR - 0.66, 0.15], [wheelR, 0.012]];
    const side = [...face, ...edge];
    const pts = [...side, ...side.map(([r, z]) => [r, -z]).reverse()].map(([r, z]) => new THREE.Vector2(r, z));
    const disc = new THREE.Mesh(new THREE.LatheGeometry(pts, 128), steel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.9, 48), steel);
    g.add(disc, hub);
    g.rotation.z = HALF; // stands across the tube
    return g;
  };
  const wheels = starts.slice(1).map((x) => {
    const g = wheel();
    g.position.x = x;
    room.add(g);
    return g;
  });

  // The straight tube's own caps, with the PT mark on top.
  const ends = [-1, 1].map((side) => {
    const cap = buildCap(1);
    placeCap(cap, new THREE.Vector3(), new THREE.Vector3(side, 0, 0));
    room.add(cap);
    return { cap, side };
  });

  /* ---------- Rest of the logo ---------- */
  const size = LOGO.w / PX;
  const whole = new THREE.Group();
  whole.scale.setScalar(size);
  whole.add(logo.flat);
  const { inner, letters } = logo.pieces(); // the outline is the tube
  const rest = new THREE.Group();
  [...inner, ...letters].forEach((p) => rest.add(p.group));
  whole.add(rest);
  room.add(whole);

  /* The camera: what it looks at, how wide a view, and from which side. */
  const aim = new THREE.Vector3();
  const shoot = (g, x, y, wide, yaw = 0, pitch = 0) => {
    eye.rotation.set(pitch, yaw, 0, "YXZ");
    aim.set(0, 0, 1).applyEuler(eye.rotation);
    eye.position.set(x, y, 0).addScaledVector(aim, wide / (2 * half * aspect));
    hang(g);
  };
  const COIL_W = tall ? 56 : 140;
  const NAME_W = tall ? 13.2 : 19;
  const TUBE_W = TUBE + (tall ? 3.4 : 7);
  const FIT_W = tall ? 22.5 : 43;
  const MARK_W = tall ? 84 : 205; // the mark alone, before the name comes
  const MARK_Y = (LOGO.h / 2 - 198) / PX;
  const LOGO_W = size / (tall ? 0.8 : 0.45);
  const ease = (a, b, k) => Math.exp(lerp(Math.log(a), Math.log(b), k));

  // The site's own coppers: soft for the coil, hard for the tube it becomes.
  const skin = coil.group.children[0].material;
  const soft = new THREE.Color(FINISHES.soft.color);
  const hard = new THREE.Color(FINISHES.hard.color);

  const pose = (t) => {
    skin.color.lerpColors(soft, hard, inOut(seg(t, 1.5, 3.5)));
    light(-1.05, 0); // as the copper looks in the site's 3D views
    const cut = t >= WHOLE[0];
    roll.visible = !cut;
    room.visible = cut;
    const turn = lerp(0.26, 0, inOut(seg(t, 0, 3.6)));
    if (!cut) {
      const k = seg(t, ...ROLL);
      const laid = FAR * k * k * (3 - 2 * k);
      const near = inOut(seg(t, 1.1, 3.9));
      const path = rolling(laid);
      coil.set(path, { letters: lerp(0.2, 0.125, near) });
      const wide = ease(COIL_W, NAME_W, near);
      // Stays with the coil at first, then lets it go and settles on a name.
      shoot(roll, lerp(laid, HERE, inOut(seg(t, 0.9, 3.7))), radiusAt(LENGTH - laid) * (1 - inOut(seg(t, 0.9, 3.1))), wide, turn, -turn * 0.35);
      return;
    }
    const paint = inOut(seg(t, ...FLAT));
    const pull = inOut(seg(t, MERGE[0] - 0.35, MERGE[1] - 0.25));
    // Drawn apart along the line first, then into their places.
    const apart = (tall ? 0.5 : 1.5) * inOut(seg(t, ...PART));
    pieces.forEach((p) => {
      const lag = p.i * 0.06;
      const form = inOut(seg(t, FORM[0] + lag, FORM[1] - 0.24 + lag));
      const merge = inOut(seg(t, MERGE[0] + lag, MERGE[1] - 0.24 + lag));
      p.group.visible = paint < 1;
      if (!p.group.visible) return;
      const { path, socket } = pose1(p, form, merge);
      const gap = t > CUT[0] ? 0.12 * seg(t, CUT[0], PART[0]) : 0;
      p.tube.set(path, { letters: 0.125, show: () => 1 - seg(form, 0.02, 0.22) });
      const [sx, sy] = SLOTS[p.i];
      const x0 = p.from + (p.i - 2) * (gap + apart);
      p.group.position.set(lerp(lerp(x0, sx, form), p.to.mid.x, merge), lerp(sy * form, p.to.mid.y, merge), Math.sin(Math.PI * merge) * (6 + p.i * 5));
      const live = form * (1 - merge);
      p.group.rotation.set(0.2 * live, live * (0.42 * Math.sin((t - 5.2) * 0.9 + p.i * 0.9)), 0);
      p.bands.forEach((b) => {
        b.material.opacity = inOut(seg(form, 0.97, 1)) * (1 - seg(merge, 0, 0.03));
        b.visible = b.material.opacity > 0;
      });
      if (p.branch) {
        p.branch.group.visible = socket > 0;
        const long = lerp(0.6, 2.7, socket);
        p.branch.set({ at: (u) => ({ x: 0, y: u * long, tx: 0, ty: 1 }), R: lerp(0.5, 0.985, seg(socket, 0, 0.6)), len: long, swell: (u) => 1 + socket * (0.11 * inOut(seg(u * long, long - D - 0.22, long - D)) - 0.025 * seg(u * long, long - 0.05, long)) });
      }
    });
    wheels.forEach((w, i) => {
      const k = seg(t, CUT[0], CUT[1]);
      const down = k < 0.5 ? inOut(k * 2) : 1 - inOut(k * 2 - 1);
      w.visible = k < 1 && k > 0;
      w.position.y = lerp(tall ? 20 : 13, wheelR - 1.4, down);
      w.position.x = starts[i + 1] + (i - 1.5) * 0.12 * seg(t, CUT[0], PART[0]);
      w.rotation.x = t * 9;
    });

    ends.forEach(({ cap, side }) => {
      const off = seg(t, ...UNCAP);
      cap.visible = off < 1;
      cap.position.set(side * (TUBE / 2 + 2 * apart + 22 * off * off * off), -5 * off * off * off, 0);
    });

    const show = inOut(seg(t, ...WHOLE));
    const away = inOut(seg(t, PART[0], 7.1));
    const back = inOut(seg(t, MERGE[1] - 0.3, 10.65));
    // A little from the side while it is cut, so the wheels and the cut ends show.
    const side = 0.26 * inOut(seg(t, WHOLE[0], WHOLE[1])) * (1 - inOut(seg(t, PART[1], FORM[1])));
    shoot(room, 0, MARK_Y * pull * (1 - back), ease(ease(ease(ease(NAME_W, TUBE_W, show), FIT_W, away), MARK_W, pull), LOGO_W, back), side, -0.12 * side);

    rest.visible = paint < 1;
    inner.forEach((p, i) => arrive(p, out3(seg(t, FILL + i * 0.06, FILL + i * 0.06 + 0.6)), -2.4));
    letters.forEach((p, i) => arrive(p, out3(seg(t, NAME + i * 0.04, NAME + i * 0.04 + 0.55)), -1.6));
    logo.flat.visible = paint > 0;
    logo.flat.material.opacity = paint;
  };
  return run(pose);
}
