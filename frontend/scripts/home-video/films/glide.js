/**
 * "Glide": the site's own 3D models in one calm, unbroken move.
 *
 *   PT mark -> its outer line, a tube bent to the shape of the mark, opens at
 *   the foot and unbends into a whole straight tube -> it swings round and
 *   comes a little closer -> it runs on into a coil ->
 *   the coil tips over and the fittings open out of it -> they close up into
 *   the PT mark, which stays as the page's hero
 *
 * The first and last frames are the same picture, the one the page shows
 * before and after the film. Nothing flies at the camera or past it.
 *
 * It plays once and stops on its last frame. The page's heading and buttons
 * stand below it from the start (review/Films.jsx), over the bottom of the
 * frame, so everything happens in the ZONE at the top of it. What has to pass
 * the zone's edge on its way out fades as it does.
 *
 * The desktop frame is very wide: most screens show only the middle of it.
 *
 * render(t, dt) is a pure function of time. Every frame averages several
 * draws a moment apart, for smooth edges and a trace of motion blur. There is
 * no focus blur: on a web page it just looks unsharp.
 *
 * Each act has its own camera. The real camera never moves: an act's objects
 * hang in a stage that is given the inverse of that act's camera, so two acts
 * can overlap in one picture.
 */
import * as THREE from "three";
import {
  COPPER_TUBE,
  FINISHES,
  applyFinish,
  buildCap,
  copperMaterial,
  drawPrintLine,
  finishEnvironment,
  placeCap,
  printCols,
  printMaterial,
} from "../../../src/components/product3d/copperScene.js";
import { REST, buildFitting, centred, fittingMats } from "../../../src/components/product3d/fittingsScene.js";
import markUrl from "../../../src/assets/favicon.webp";

export const DURATION = 10.2; // seconds of film
/* The part of the frame's height above the heading. */
const ZONE = { wide: 0.69, tall: 0.65 };
export const flat = true; // draws itself, without the shared studio

const TAU = Math.PI * 2;
const { lerp, clamp } = THREE.MathUtils;
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const inOut = (x) => x * x * x * (x * (6 * x - 15) + 10);

/* Smooth curve through keys [time, ...values] (monotone in time, no stops at
   the keys). */
const track = (keys) => (t) => {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (t > keys[i + 1][0]) i += 1;
  const [k0, k1] = [keys[i], keys[i + 1]];
  const h = k1[0] - k0[0];
  const u = (t - k0[0]) / h;
  const slope = (j, c) => (j <= 0 || j >= n - 1 ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0]));
  return k0.slice(1).map((v, c) => {
    const w = k1[c + 1];
    const m0 = slope(i, c + 1) * h;
    const m1 = slope(i + 1, c + 1) * h;
    return (2 * u ** 3 - 3 * u * u + 1) * v + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * w + (u ** 3 - u * u) * m1;
  });
};

/* ---------- Timeline (seconds) ---------- */
const THIN = [0.12, 0.95]; // the lines inside the mark thin away
const SWAP = [0.2, 0.42]; // its outer line becomes a tube, in place
const UNBEND = [0.35, 2.65]; // which opens and unbends
const PRINT = [2.2, 2.8]; // and shows its print
// Everything below, and the tracks of size and camera, count from here.
const LATER = 0.6;
const WIND = [3.35, 6.6]; // until then the whole tube is held in view, cap to cap
const CLOSE = [6.75, 7.65]; // the coil tips over
const OPEN = [7.05, 8.05]; // the fittings open out
const GATHER = [8.35, 9.05];
const MARK = [8.55, 9.45];

/* ---------- Tube that winds into a coil ----------
   Always an Archimedean spiral of some number of turns and length: with
   almost no turns that is a straight tube. Turns are never closer than the
   pitch, so the tube cannot cut through itself on the way. */
export const START = { len: 22, R: 1, dip: 0 };
/* The coil has the proportions of the product 3D coil (buildCoil): 14 close
   turns of thin tube, seen square from the front. */
const PITCH = 0.074 / 0.034; // step per turn, in tube radii
const END = { turns: 14, R: 0.121, r0: (0.121 * 0.62) / 0.034 };
/* Another coil: fewer turns of thicker tube, for pictures seen very small. */
export const setCoil = (coil = {}) => {
  Object.assign(END, coil);
  END.pitch = END.R * PITCH;
  END.len = TAU * END.turns * (END.r0 + (END.turns * END.pitch) / 2);
};
setCoil();
const SEGS = 2600;
const PRINTS = [0.155, 0.5, 0.845, 0.3275, 0.6725]; // the last two only once it is a coil

const grid = (segs, radial) => {
  const geo = new THREE.BufferGeometry();
  const n = (segs + 1) * (radial + 1);
  const attr = (name) => geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  ["position", "normal"].forEach(attr);
  const uv = new Float32Array(n * 2);
  const index = [];
  for (let i = 0; i <= segs; i += 1) {
    for (let j = 0; j <= radial; j += 1) {
      const k = i * (radial + 1) + j;
      uv[k * 2] = i / segs;
      uv[k * 2 + 1] = j / radial;
      if (i < segs && j < radial) index.push(k, k + radial + 1, k + 1, k + radial + 1, k + radial + 2, k + 1);
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.userData = { segs, radial };
  return geo;
};

/* Lights the coil as in the product 3D view, where it lies flat and is seen from
   above: the studio turns with it. Its copper goes from the hard tube's finish
   to the soft coil's. */
const HARD = new THREE.Color(FINISHES.hard.color);
const SOFT = new THREE.Color(FINISHES.soft.color);
const dress = (mat, k) => {
  mat.color.lerpColors(HARD, SOFT, k);
  mat.envMapIntensity = lerp(FINISHES.hard.envIntensity, FINISHES.soft.envIntensity, k);
  mat.envMapRotation.x = (k * Math.PI) / 2;
};

export const fade = (object, shown) =>
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.material.userData.ink ??= o.material.transparent; // the prints are see-through anyway
    o.material.opacity = shown;
    const clear = o.material.userData.ink || shown < 1;
    if (clear !== o.material.transparent) o.material.needsUpdate = true; // three ignores opacity otherwise
    o.material.transparent = clear;
  });

/* `print` is the marking: how many dots long, how to draw it, and its height as
   a share of the way round the straight tube. */
const PRINT_LINE = { cols: printCols(), draw: drawPrintLine, height: 0.15 };
export const buildWindingTube = (maxAniso, print = PRINT_LINE) => {
  const group = new THREE.Group();
  const add = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const skin = add(grid(SEGS, 48), copperMaterial(true, maxAniso, COPPER_TUBE));
  const caps = [buildCap(1), buildCap(1)];
  const plugs = [buildCap(1, "pu"), buildCap(1, "pu")]; // the coil's own caps
  group.add(...caps, ...plugs);

  const pitch = 16;
  const lineLen = print.cols * pitch;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(lineLen * 1.04);
  canvas.height = 11 * pitch;
  const c = canvas.getContext("2d");
  c.translate(lineLen * 0.02, 2 * pitch);
  print.draw(c, pitch);
  const prints = PRINTS.map(() => {
    const m = add(grid(240, 12), printMaterial(canvas, maxAniso));
    m.renderOrder = 2;
    // Seen small, the dots thin out and the bright copper drowns them; this
    // lays the ink on thicker as the tube draws out.
    const gain = { value: 1 };
    m.material.userData.gain = gain;
    m.material.onBeforeCompile = (shader) => {
      shader.uniforms.gain = gain;
      shader.fragmentShader = `uniform float gain;\n${shader.fragmentShader}`.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n diffuseColor.a = min(1.0, diffuseColor.a * gain);",
      );
    };
    return m;
  });

  const shape = (k) => {
    const turns = Math.max(0.001, END.turns * k ** 1.9); // slow into the first bend
    const R = Math.exp(lerp(Math.log(START.R), Math.log(END.R), Math.min(1, k * 1.4)));
    const p = R * PITCH;
    // Never so short that the hole in the middle closes on the way.
    const drawn = Math.exp(lerp(Math.log(START.len), Math.log(END.len), k * k));
    const open = TAU * turns * (END.r0 * Math.sqrt(k) + (p * turns) / 2);
    const len = (drawn ** 8 + open ** 8) ** 0.125 / 2 ** (0.125 * k ** 8);
    const m = len / (TAU * turns);
    const a0 = -Math.PI * turns;
    const at = (u) => {
      const a = lerp(a0, -a0, u);
      const r = m + (p * a) / TAU;
      const x = r * Math.sin(a);
      const y = m - r * Math.cos(a);
      const dr = p / TAU;
      const tx = r * Math.cos(a) + dr * Math.sin(a);
      const ty = r * Math.sin(a) - dr * Math.cos(a);
      const l = Math.hypot(tx, ty);
      return { x, y, tx: tx / l, ty: ty / l };
    };
    // Its middle and how far it reaches from there, as smooth averages, so the
    // picture can hold it at a steady size however it bends.
    const N = 400;
    const q = Array.from({ length: N + 1 }, (_, n) => at(n / N));
    let cx = q.reduce((v, o) => v + o.x, 0) / (N + 1);
    let cy = q.reduce((v, o) => v + o.y, 0) / (N + 1);
    const farthest = () => q.reduce((v, o) => Math.max(v, Math.hypot(o.x - cx, o.y - cy)), 1e-6);
    for (let pass = 0; pass < 70; pass += 1) {
      const f = farthest();
      let [sx, sy, sw] = [0, 0, 0];
      q.forEach((o) => {
        const w = (Math.hypot(o.x - cx, o.y - cy) / f) ** 10;
        sx += o.x * w;
        sy += o.y * w;
        sw += w;
      });
      cx += (sx / sw - cx) * 0.1;
      cy += (sy / sw - cy) * 0.1;
    }
    const far = farthest();
    const reach = far * (q.reduce((v, o) => v + (Math.hypot(o.x - cx, o.y - cy) / far) ** 24, 0) / (N + 1)) ** (1 / 24) + R;
    return {
      at, R, len, turns, reach, cx, cy,
    };
  };

  // Surface at radius r round the line from u0 to u1.
  // Its section is round, or that of the mark's flat lines (see bentTube).
  const fill = (geo, s, u0, u1, r, v0, v1, roll) => {
    const { segs, radial } = geo.userData;
    const pos = geo.attributes.position.array;
    const nor = geo.attributes.normal.array;
    let k = 0;
    for (let i = 0; i <= segs; i += 1) {
      const q = s.at(lerp(u0, u1, i / segs));
      for (let j = 0; j <= radial; j += 1) {
        const a = lerp(v0, v1, j / radial) * TAU + roll; // 0 faces +Z, then up
        let up = Math.sin(a);
        let to = Math.cos(a);
        let [pu, pt] = [up, to];
        if (s.square) {
          const n = 2 / s.square;
          const pow = (x, e) => Math.sign(x) * Math.abs(x) ** e;
          [pu, pt] = [pow(up, n), pow(to, n) * s.deep];
          [up, to] = [pow(up, 2 - n), pow(to, 2 - n) / s.deep];
          const l = Math.hypot(up, to);
          up /= l;
          to /= l;
        }
        nor[k] = -q.ty * up;
        nor[k + 1] = q.tx * up;
        nor[k + 2] = to;
        pos[k] = q.x - s.cx - q.ty * pu * r;
        pos[k + 1] = q.y - s.cy + q.tx * pu * r;
        pos[k + 2] = pt * r;
        k += 3;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  };

  const end = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const set = (k, roll, shown = 1, printed = 1, bent = null) => {
    const s = bent || shape(k);
    fill(skin.geometry, s, 0, 1, s.R, -0.5, 0.5, roll);
    dress(skin.material, k);
    if (bent) skin.material.envMapRotation.x = bent.light;
    [skin, ...caps, ...plugs].forEach((o) => fade(o, shown));
    [...caps, ...plugs].forEach((cap, n) => {
      const i = n % 2;
      cap.visible = n > 1 === k > 0.6;
      const q = s.at(i);
      placeCap(cap, end.set(q.x - s.cx, q.y - s.cy, 0), dir.set(q.tx, q.ty, 0).multiplyScalar(i ? 1 : -1));
      cap.scale.setScalar(s.R * (bent ? bent.caps : 1));
    });
    const letters = lerp(print.height, 0.27, k);
    const share = (letters * TAU * s.R * canvas.width) / canvas.height / s.len;
    const off = -0.085 * (1 - k); // below the dark reflection; on the coil it faces us
    prints.forEach((m, i) => {
      // One print on the straight tube, the rest as it gets longer.
      const on = i === 1 ? printed : seg(k, 0.55 + 0.1 * (i > 2), 0.85 + 0.1 * (i > 2));
      m.visible = on > 0;
      m.material.opacity = on * shown;
      m.material.userData.gain.value = lerp(1.3, 3.2, k);
      if (on) fill(m.geometry, s, PRINTS[i] - share / 2, PRINTS[i] + share / 2, s.R * 1.003, off - letters / 2, off + letters / 2, roll);
    });
  };
  return { group, set, skin, caps, reach: (k) => shape(k).reach };
};

/* ---------- PT mark, cut from the site's logo file ----------
   Its alpha is blurred a little and traced where it crosses one half, which
   gives smooth outlines finer than its pixels; then extruded with a bevel. */
const markField = (img) => {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);
  const P = 4;
  const gw = w + 2 * P;
  const gh = h + 2 * P;
  let f = new Float32Array(gw * gh);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) f[(y + P) * gw + x + P] = data[(y * w + x) * 4 + 3] / 255;
  }
  const K = [0.061, 0.242, 0.394, 0.242, 0.061];
  [1, gw, 1, gw, 1, gw].forEach((step) => {
    const g = new Float32Array(f.length);
    for (let y = 2; y < gh - 2; y += 1) {
      for (let x = 2; x < gw - 2; x += 1) {
        const i = y * gw + x;
        for (let d = -2; d <= 2; d += 1) g[i] += f[i + d * step] * K[d + 2];
      }
    }
    f = g;
  });
  return { f, gw, gh, height: h };
};

const traceField = (f, gw, gh) => {
  // Marching squares; each crossing point is keyed by its grid edge.
  const next = new Map();
  const pts = new Map();
  const cross = (i, j) => {
    const [a, b] = i < j ? [i, j] : [j, i];
    const key = `${a}_${b}`;
    if (!pts.has(key)) {
      const t = (0.5 - f[a]) / (f[b] - f[a]);
      const ax = a % gw;
      const ay = Math.floor(a / gw);
      const bx = b % gw;
      const by = Math.floor(b / gw);
      pts.set(key, new THREE.Vector2(lerp(ax, bx, t) - gw / 2, gh / 2 - lerp(ay, by, t)));
    }
    return key;
  };
  for (let y = 0; y < gh - 1; y += 1) {
    for (let x = 0; x < gw - 1; x += 1) {
      const c = [y * gw + x, y * gw + x + 1, (y + 1) * gw + x + 1, (y + 1) * gw + x];
      const inside = c.map((i) => f[i] > 0.5);
      const ins = [];
      const outs = [];
      for (let e = 0; e < 4; e += 1) {
        const n = (e + 1) % 4;
        if (inside[e] === inside[n]) continue;
        (inside[e] ? outs : ins).push(cross(c[e], c[n]));
      }
      // Directed the same way round every cell, so segments join end to end.
      outs.forEach((o, i) => next.set(o, ins[i]));
    }
  }
  const loops = [];
  while (next.size) {
    let key = next.keys().next().value;
    let loop = [];
    while (next.has(key)) {
      loop.push(pts.get(key));
      const n = next.get(key);
      next.delete(key);
      key = n;
    }
    if (loop.length < 12) continue;
    for (let pass = 0; pass < 14; pass += 1) {
      const src = loop;
      loop = src.map((p, i) => {
        const a = src[(i + src.length - 1) % src.length];
        const b = src[(i + 1) % src.length];
        return new THREE.Vector2(p.x / 2 + (a.x + b.x) / 4, p.y / 2 + (a.y + b.y) / 4);
      });
    }
    loops.push(loop);
  }
  return loops;
};

const within = (p, poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
};

/* The middle of the mark's outer line, clockwise from the foot of the T, as
   evenly spaced points with the heading at each. */
const LINE_N = 3000;
const middleLine = (outer, inner) => {
  let pts = inner.map((p) => {
    let best = outer[0];
    let d = Infinity;
    outer.forEach((o) => {
      const e = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
      if (e < d) [d, best] = [e, o];
    });
    return new THREE.Vector2((p.x + best.x) / 2, (p.y + best.y) / 2);
  });
  const area = pts.reduce((v, p, i) => v + p.cross(pts[(i + 1) % pts.length]), 0);
  if (area > 0) pts.reverse();
  // The very bottom is level for a few points: start from the middle of them.
  const low = Math.min(...pts.map((p) => p.y));
  const flat = pts.filter((p) => p.y < low + 0.4);
  const footX = flat.reduce((v, p) => v + p.x, 0) / flat.length;
  const foot = pts.reduce((b, p, i) => (p.y < low + 3 && Math.abs(p.x - footX) < Math.abs(pts[b].x - footX) ? i : b), pts.indexOf(flat[0]));
  pts = [...pts.slice(foot), ...pts.slice(0, foot + 1)];
  const run = [0];
  for (let i = 1; i < pts.length; i += 1) run.push(run[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const len = run[run.length - 1];
  const even = [];
  for (let n = 0, i = 0; n <= LINE_N; n += 1) {
    const d = (len * n) / LINE_N;
    while (i < pts.length - 2 && run[i + 1] < d) i += 1;
    even.push(pts[i].clone().lerp(pts[i + 1], clamp((d - run[i]) / (run[i + 1] - run[i] || 1), 0, 1)));
  }
  const heading = [];
  for (let n = 0; n < LINE_N; n += 1) {
    let h = Math.atan2(even[n + 1].y - even[n].y, even[n + 1].x - even[n].x);
    const last = n ? heading[n - 1] : Math.PI;
    while (h - last > Math.PI) h -= TAU;
    while (h - last < -Math.PI) h += TAU;
    heading.push(h);
  }
  return { len, heading, mid: even.reduce((v, p) => v.add(p), new THREE.Vector2()).divideScalar(LINE_N + 1) };
};

export const buildMark = (img, maxAniso) => {
  const { f, gw, gh, height } = markField(img);
  const loops = traceField(f, gw, gh);
  const px = height / 192; // the bevel below is in 192nds of the height
  const solid = (outlines) => {
    const depth = outlines.map((l, i) => outlines.filter((o, j) => j !== i && within(l[0], o)).length);
    const shapes = [];
    outlines.forEach((l, i) => {
      if (depth[i] % 2) return;
      const s = new THREE.Shape(l);
      outlines.forEach((o, j) => {
        if (depth[j] === depth[i] + 1 && within(o[0], l)) s.holes.push(new THREE.Path(o));
      });
      shapes.push(s);
    });
    return new THREE.ExtrudeGeometry(shapes, {
      depth: 16 * px,
      bevelEnabled: true,
      bevelThickness: 2.2 * px,
      bevelSize: 1.5 * px,
      bevelOffset: -1.2 * px,
      bevelSegments: 6,
    });
  };
  const reach = (l) => l.reduce((v, p) => Math.max(v, p.y), -1e9) - l.reduce((v, p) => Math.min(v, p.y), 1e9);
  const [outer, inner, ...rest] = [...loops].sort((a, b) => reach(b) - reach(a));
  const ringGeo = solid([outer, inner]);
  ringGeo.computeBoundingBox();
  const c = ringGeo.boundingBox.getCenter(new THREE.Vector3());
  const place = (geo) => geo.translate(-c.x, -c.y, -c.z).scale(1 / height, 1 / height, 1 / height);
  const copper = () => {
    const mat = copperMaterial(true, maxAniso, COPPER_TUBE);
    mat.map = null;
    mat.roughnessMap = null;
    mat.color.set(FINISHES.hard.color);
    mat.roughness = 0.17;
    return mat;
  };
  const ring = new THREE.Mesh(place(ringGeo), copper());
  const inside = new THREE.Mesh(place(solid(rest)), copper());

  // How deep inside the inner lines each pixel is, so they can be drawn thinner.
  const edge = rest.flat();
  const deep = new Float32Array(gw * gh);
  let most = 0;
  for (let y = 0; y < gh; y += 1) {
    for (let x = 0; x < gw; x += 1) {
      const p = { x: x - gw / 2, y: gh / 2 - y };
      if (!within(p, inner)) continue;
      let d = Infinity;
      for (let i = 0; i < edge.length; i += 1) d = Math.min(d, (edge[i].x - p.x) ** 2 + (edge[i].y - p.y) ** 2);
      deep[y * gw + x] = f[y * gw + x] > 0.5 ? Math.sqrt(d) : 0;
      most = Math.max(most, deep[y * gw + x]);
    }
  }
  const depths = new THREE.DataTexture(Uint8Array.from(deep, (d) => (d / most) * 255), gw, gh, THREE.RedFormat);
  depths.minFilter = THREE.LinearFilter;
  depths.magFilter = THREE.LinearFilter;
  depths.unpackAlignment = 1;
  depths.needsUpdate = true;
  const less = { value: 0 };
  inside.material.onBeforeCompile = (shader) => {
    const [ox, oy] = [(c.x + gw / 2 + 0.5) / gw, (gh / 2 - c.y + 0.5) / gh].map((v) => v.toFixed(6));
    const [kx, ky] = [height / gw, height / gh].map((v) => v.toFixed(6));
    Object.assign(shader.uniforms, { depths: { value: depths }, less });
    shader.vertexShader = `varying vec2 spot;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\n spot = vec2(${ox} + position.x * ${kx}, ${oy} - position.y * ${ky});`,
    );
    shader.fragmentShader = `varying vec2 spot;\nuniform sampler2D depths;\nuniform float less;\n${shader.fragmentShader}`.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\n if (less > 0.0 && texture2D(depths, spot).r < less) discard;",
    );
  };
  const thin = (k) => {
    less.value = k;
  };

  const group = new THREE.Group();
  group.add(ring, inside);
  const line = middleLine(outer, inner);
  line.mid.sub(c).divideScalar(height);
  line.half = Math.abs(outer.reduce((v, p) => Math.min(v, p.y), 1e9) - inner.reduce((v, p) => Math.min(v, p.y), 1e9)) / 2 / height;
  line.len /= height;
  line.deep = (10.2 * px) / height / line.half; // the mark's depth, in half widths
  return { group, ring, inside, thin, line };
};

/* The mark's outer line on its way to being the straight tube: e = 0 is the
   line as it lies in the mark, e = 1 exactly the tube that shape(0) gives.
   Every bend opens by the same share, so it unbends evenly along its length. */
const bentTube = (line, e, { size, x }) => {
  const N = LINE_N;
  const R = Math.exp(lerp(Math.log(line.half * size), Math.log(START.R), e));
  // Its length goes first, so its two legs stay clear of the heading below.
  const len = Math.exp(lerp(Math.log(line.len * size), Math.log(START.len), 1 - (1 - e) ** 2.4)) * (1 - START.dip * 4 * Math.sqrt(e) * (1 - Math.sqrt(e)));
  // Bends are eased to suit the tube's thickness, so it never folds into itself,
  // and run together into one clean bow as it opens.
  let h = line.heading;
  const w = Math.min(N / 4, Math.round(((R * 1.1) / len) * N * Math.min(1, e * 12) + N * 0.2 * inOut(seg(e, 0.02, 0.6))));
  for (let pass = 0; pass < 2 && w > 0; pass += 1) {
    const add = [0];
    const get = (i) => h[clamp(i, 0, N - 1)];
    for (let i = -w; i < N + w; i += 1) add.push(add[add.length - 1] + get(i));
    h = h.map((_, i) => (add[i + 2 * w + 1] - add[i]) / (2 * w + 1));
  }
  const px = [0];
  const py = [0];
  h = h.map((v) => v * (1 - e));
  h.forEach((v, i) => {
    px.push(px[i] + (Math.cos(v) * len) / N);
    py.push(py[i] + (Math.sin(v) * len) / N);
  });
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const at = (u) => {
    const q = clamp(u, 0, 1) * N;
    const i = Math.min(N - 1, Math.floor(q));
    const j = clamp(q - 0.5, 0, N - 1);
    const n = Math.min(N - 2, Math.floor(j));
    const v = lerp(h[n], h[n + 1], j - n);
    return { x: lerp(px[i], px[i + 1], q - i), y: lerp(py[i], py[i + 1], q - i), tx: Math.cos(v), ty: Math.sin(v) };
  };
  const round = inOut(seg(e, 0, 0.35));
  return {
    at,
    R,
    len,
    cx: mean(px) - x * (1 - e),
    cy: (Math.max(...py) + Math.min(...py)) / 2,
    square: round < 1 ? lerp(9, 2, round) : 0,
    deep: lerp(line.deep, 1, round),
    light: lerp(-0.6, 0, round),
    caps: inOut(seg(e, 0.04, 0.5)),
  };
};

/* ---------- Averaging many draws ----------
   Returns render(t, dt). `lift` moves the middle of the picture up by that
   share of half the height, to aim at the middle of the zone. */
export const averaged = ({ renderer, scene, camera, pose, width, height, samples, lift = 0 }) => {
  const type = THREE.HalfFloatType;
  const one = new THREE.WebGLRenderTarget(width, height, { type, samples: 0 });
  const sum = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false });
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = (fragment, extra) =>
    new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, w: { value: 1 } },
      vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform float w; varying vec2 q; void main() { ${fragment} }`,
      depthTest: false,
      depthWrite: false,
      ...extra,
    });
  // Each draw gets three's own Neutral tone curve, as on the site, and pure
  // white wherever there is no product.
  const addMat = quad(
    `vec4 s = texture2D(map, q);
    vec3 c = s.rgb / max(s.a, 1e-4);
    float x = min(c.r, min(c.g, c.b));
    c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
    float p = max(c.r, max(c.g, c.b));
    if (p >= 0.76) {
      float n = 1.0 - 0.0576 / (p + 0.24 - 0.76);
      c = mix(vec3(n), c * n / p, 1.0 / (0.15 * (p - n) + 1.0));
    }
    gl_FragColor = vec4(mix(vec3(1.0), c, s.a) * w, 1.0);`,
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
  );
  const showMat = quad(
    "vec3 c = clamp(texture2D(map, q).rgb / w, 0.0, 1.0); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0);",
    { blending: THREE.NoBlending },
  );
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat);
  quadScene.add(face);

  const halton = (i, b) => {
    let f = 1;
    let r = 0;
    for (let n = i; n > 0; n = Math.floor(n / b)) {
      f /= b;
      r += f * (n % b);
    }
    return r;
  };

  const render = (time, dt = 0) => {
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    for (let i = 0; i < samples; i += 1) {
      pose(time + dt * ((i + 0.5) / samples - 0.5));
      camera.updateProjectionMatrix();
      const e = camera.projectionMatrix.elements;
      e[8] += ((halton(i + 1, 2) - 0.5) * 2) / width;
      e[9] += ((halton(i + 1, 3) - 0.5) * 2) / height - lift;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.setRenderTarget(one);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(sum);
      face.material = addMat;
      addMat.uniforms.map.value = one.texture;
      renderer.render(quadScene, quadCam);
    }
    renderer.setRenderTarget(null);
    face.material = showMat;
    showMat.uniforms.map.value = sum.texture;
    showMat.uniforms.w.value = samples;
    renderer.render(quadScene, quadCam);
  };
  return render;
};

/* Where each fitting hangs: wide frame, then tall frame. x, y, z, size,
   then its turn (x, y, z) and how fast it tumbles. The whole group is then
   measured and moved to sit exactly in the middle (see fitting the group). */
const FITTINGS = [
  { type: "tee", wide: [0, -0.1, 0.4, 0.84], tall: [0, 0, 0.4, 0.72], turn: [0.42, -0.5, 0.06], spin: [0.05, 0.16, 0.02] },
  { type: "elbow90", wide: [-7.9, 0.35, 0, 0.74], tall: [-2.6, 2.75, 0, 0.62], turn: [0.45, 0.6, -0.3], spin: [0.06, 0.16, -0.04] },
  { type: "ubend", wide: [-4.25, 0.7, -0.8, 0.76], tall: [2.35, 2.9, -0.6, 0.62], turn: [0.3, 0.35, Math.PI + 0.1], spin: [0.05, -0.15, 0.03] },
  { type: "reducer", wide: [-5.9, -1.75, 0.4, 0.52], tall: [-2.7, -2.7, 0.4, 0.56], turn: [0.9, 0.45, -0.6], spin: [0.08, 0.12, 0.06] },
  { type: "elbow45", wide: [7.4, 0.1, 0, 0.78], tall: [2.6, -2.7, 0, 0.64], turn: [0.3, -0.5, 0.3], spin: [-0.05, 0.16, 0.05] },
  { type: "coupling", wide: [4.1, 0.9, 0, 0.56], tall: [0, -3.9, 0, 0.5], turn: [0.6, 0.35, 0.35], spin: [0.08, -0.12, 0.04] },
];

export async function makeFilm(width, height, samples = 12) {
  const img = new Image();
  img.src = markUrl;
  await img.decode();
  const tall = width / height < 1.3;
  START.dip = tall ? 0 : 0.2; // the wide frame has little height to spare
  const zone = tall ? ZONE.tall : ZONE.wide;

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const finish = FINISHES.hard;
  scene.environment = finishEnvironment(renderer, finish);
  scene.environmentIntensity = finish.envIntensity;
  const camera = new THREE.PerspectiveCamera(tall ? 50 : 40, width / height, 0.15, 120);

  const stage = () => {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    scene.add(g);
    return g;
  };
  const eye = new THREE.PerspectiveCamera();
  const film = (g, [x, y, z, tx, ty, tz, roll = 0]) => {
    eye.position.set(x, y, z);
    eye.up.set(Math.sin(roll), Math.cos(roll), 0);
    eye.lookAt(tx, ty, tz);
    eye.updateMatrixWorld(true);
    g.matrix.copy(eye.matrixWorld).invert();
    g.matrixWorldNeedsUpdate = true;
  };

  /* Act 1: tube and coil */
  const tubeStage = stage();
  const tube = buildWindingTube(maxAniso);
  tubeStage.add(tube.group);
  // Half the frame's height and width at distance 1, and how much of the width
  // is sure to be on screen: wide frames lose their sides on most screens.
  const H = Math.tan((camera.fov * Math.PI) / 360) * zone;
  const W = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
  const SAFE = tall ? 0.88 : 0.58;
  // The camera only swings round; it never moves in or out. How large the tube
  // is seen is set directly, as the share of the half width it reaches: always
  // all of it in frame, from cap to cap, then the coil, which only grows as it winds.
  const FAR = tall ? 21 : 26;
  const fits1 = Math.min(W * SAFE, H * 0.9) * 0.92;
  const line = 0.94 * W * SAFE; // a line's smooth reach is a little under its true one
  const size1 = track([
    [0, line],
    [3.5, line],
    [4.6, fits1 * (tall ? 0.7 : 0.8)],
    [6.5, fits1],
    [9.6, fits1],
  ]);
  const cam1 = track(
    tall
      ? [
          [0, 0, 0, FAR, 0, 0, 0, 0],
          [1.7, 0, 0, FAR, 0, 0, 0, 0],
          [2.5, -4.6, 1.8, FAR * 0.98, -0.2, 0, 0, -0.12],
          [3.5, -5.6, 2.2, FAR * 0.97, -0.2, 0, 0, -0.16],
          [5.2, -2.4, 1.2, FAR * 0.99, 0, 0, 0, -0.1],
          [6.6, 0, 0, FAR, 0, 0, 0, 0],
          [9.6, 0, 0, FAR, 0, 0, 0, 0],
        ]
      : [
          [0, 0, 0, FAR, 0, 0, 0, 0],
          [1.7, 0, 0, FAR, 0, 0, 0, 0],
          [2.5, -8.2, 1.6, FAR * 0.97, -1.7, 0, 0, -0.04],
          [3.5, -9.4, 2, FAR * 0.96, -2, 0, 0, -0.05],
          [5.2, -3.6, 1, FAR * 0.99, 0, 0, 0, -0.03],
          [6.6, 0, 0, FAR, 0, 0, 0, 0],
          [9.6, 0, 0, FAR, 0, 0, 0, 0],
        ],
  );

  /* Act 2: fittings */
  let D = 20; // how far off they are filmed from, set below
  const fitStage = stage();
  const mats = fittingMats(maxAniso);
  const fits = FITTINGS.map((f) => {
    const body = buildFitting(f.type, mats, maxAniso).group;
    body.rotation.z = REST[f.type];
    const turned = new THREE.Group();
    turned.add(body);
    const { wrap } = centred(turned);
    const slot = new THREE.Group();
    slot.add(wrap);
    fitStage.add(slot);
    return { ...f, slot, place: tall ? f.tall : f.wide };
  });

  /* Act 3: the mark */
  const markStage = stage();
  const mark = buildMark(img, maxAniso);
  markStage.add(mark.group);

  applyFinish(scene, finish);
  tube.skin.material.envMap = scene.environment;
  [mark.ring, mark.inside].forEach(({ material }) => {
    material.envMap = scene.environment;
    material.envMapIntensity = finish.envIntensity;
    material.envMapRotation.x = -0.6; // so its flat face shows deep copper, not the lights
  });

  const markSize = 22 * H * (tall ? 0.66 : 0.8);
  // The mark, square to us at away = 0, tipped over into a level line at 1.
  const leftOut = tall ? 0.025 : 0;
  const setMark = (away) => {
    film(markStage, [0, 0, 11, 0, 0, 0, 0]);
    mark.group.scale.setScalar(markSize * lerp(1, 0.62, away));
    // Phones: the leg of the P is left of the mark's middle, which shows right
    // above the centred heading; this splits the difference.
    mark.group.position.set(leftOut * markSize * (1 - away), 0, 0);
    mark.group.rotation.set(away * Math.PI * 0.5, 0, 0);
    fade(mark.group, 1 - inOut(seg(away, 0.93, 0.995)));
  };

  const placeFits = (t, open, gone) => {
    film(fitStage, [mid.x, mid.y, D, mid.x, mid.y, 0, 0]);
    const s = t - 8.2;
    fits.forEach((f, i) => {
      const [x, y, z, size] = f.place;
      const e = inOut(clamp(open * 1.25 - i * 0.05, 0, 1)) * (1 - inOut(clamp(gone * 1.2 - i * 0.04, 0, 1)));
      const c = 1 - e;
      f.slot.visible = e > 0.004;
      f.slot.position.set(lerp(mid.x, x, e), lerp(mid.y, y, e), z * e);
      f.slot.scale.setScalar(Math.max(0.001, size * e));
      f.slot.rotation.set(f.turn[0] + f.spin[0] * s + c * 0.7, f.turn[1] + f.spin[1] * s + c * (gone ? -1.5 : 1.5), f.turn[2] + f.spin[2] * s);
    });
  };
  // Fitting the group: measured at rest, then centred and sized to the frame.
  const mid = new THREE.Vector3();
  {
    const v = new THREE.Vector3();
    for (let pass = 0; pass < 6; pass += 1) {
      placeFits(8.2, 1, 0);
      scene.updateMatrixWorld(true);
      const b = [1e9, -1e9, 1e9, -1e9];
      fitStage.traverse((o) => {
        if (!o.isMesh) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i += 3) {
          v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
          const [px, py] = [v.x / -v.z, v.y / -v.z];
          b[0] = Math.min(b[0], px);
          b[1] = Math.max(b[1], px);
          b[2] = Math.min(b[2], py);
          b[3] = Math.max(b[3], py);
        }
      });
      mid.x += ((b[0] + b[1]) / 2) * D;
      mid.y += ((b[2] + b[3]) / 2) * D;
      D *= Math.max((b[1] - b[0]) / 2 / (W * (tall ? 0.74 : SAFE)), (b[3] - b[2]) / 2 / (H * (tall ? 0.78 : 0.8)));
    }
  }

  const pose = (time) => {
    const now = clamp(time, 0, DURATION);
    const t = now - LATER;

    tubeStage.visible = now > SWAP[0] && t < CLOSE[1];
    if (tubeStage.visible) {
      const k = inOut(seg(t, ...WIND));
      const shut = inOut(seg(t, ...CLOSE));
      const scale = (size1(t)[0] * FAR) / tube.reach(k);
      const e = inOut(seg(now, ...UNBEND));
      let bent = null;
      if (e < 1) {
        // The mark's size and place, as this act's camera sees them.
        const size = ((markSize / 11) * FAR) / scale;
        bent = bentTube(mark.line, e, { size, x: (mark.line.mid.x + leftOut) * size });
        if (now < SWAP[1]) bent.R *= 0.96; // just inside the mark's own line until that has gone
      }
      tube.set(k, 0.12 * (1 - k), 1 - inOut(seg(shut, 0.82, 1)), inOut(seg(now, ...PRINT)), bent);
      // One slow turn while it winds, still easing out as it closes.
      tube.group.rotation.set(-shut * Math.PI * 0.5, 0, -inOut(seg(t, WIND[0], CLOSE[1] + 0.6)) * 2.6, "XYZ");
      tube.group.scale.setScalar(scale * lerp(1, 0.5, shut));
      film(tubeStage, cam1(t));
    }

    fitStage.visible = t > OPEN[0] && t < GATHER[1] + 0.05;
    if (fitStage.visible) placeFits(t, seg(t, ...OPEN), seg(t, ...GATHER));

    const leaving = now < THIN[1];
    markStage.visible = leaving || t > MARK[0];
    if (markStage.visible) setMark(leaving ? 0 : 1 - inOut(seg(t, ...MARK)));
    mark.ring.visible = !leaving || now < SWAP[1];
    if (leaving) fade(mark.ring, 1 - inOut(seg(now, ...SWAP)));
    const less = leaving ? inOut(seg(now, ...THIN)) : 0;
    mark.thin(less * 0.62); // by then only scraps of the thicker lines are left
    if (leaving) fade(mark.inside, 1 - inOut(seg(less, 0.3, 0.95)));
  };

  const render = averaged({ renderer, scene, camera, pose, width, height, samples, lift: 1 - zone });

  return { canvas: renderer.domElement, render };
}
