/**
 * "Zoomed in": the site's own 3D models, filmed huge.
 *
 *   giant tube racing past -> winds up into a coil -> dive through the coil's
 *   centre -> fittings all round -> PT mark, which stays as the page's hero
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

export const DURATION = 8; // seconds of film
/* The part of the frame's height above the heading. */
const ZONE = { wide: 0.69, tall: 0.65 };
export const flat = true; // draws itself, without the shared studio
const SPEED = 1.3; // the timeline below runs this much faster on screen

const TAU = Math.PI * 2;
const { lerp, clamp } = THREE.MathUtils;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const inOut = (x) => x * x * x * (x * (6 * x - 15) + 10);
const out3 = (x) => 1 - (1 - x) ** 3;
const in3 = (x) => x * x * x;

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

/* ---------- Timeline (SPEED of these to a second) ---------- */
const WIND = [3.0, 5.3];
const DIVE = [6.3, 7.35];
const FIT = [6.55, 9.75];
const MARK = [8.7, 10.1];

/* ---------- Tube that winds into a coil ----------
   Always an Archimedean spiral of some number of turns and length: with
   almost no turns that is a straight tube. Turns are never closer than the
   pitch, so the tube cannot cut through itself on the way. */
const START = { len: 36, R: 1 };
/* The coil has the proportions of the product 3D coil (buildCoil): 14 close
   turns of thin tube, seen square from the front. */
const PITCH = 0.074 / 0.034; // step per turn, in tube radii
const END = { turns: 14, R: 0.121, r0: (0.121 * 0.62) / 0.034 };
END.pitch = END.R * PITCH;
END.len = TAU * END.turns * (END.r0 + (END.turns * END.pitch) / 2);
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

const fade = (object, shown) =>
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.material.userData.ink ??= o.material.transparent; // the prints are see-through anyway
    o.material.opacity = shown;
    const clear = o.material.userData.ink || shown < 1;
    if (clear !== o.material.transparent) o.material.needsUpdate = true; // three ignores opacity otherwise
    o.material.transparent = clear;
  });

const buildWindingTube = (maxAniso) => {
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
  const lineLen = printCols() * pitch;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(lineLen * 1.04);
  canvas.height = 11 * pitch;
  const c = canvas.getContext("2d");
  c.translate(lineLen * 0.02, 2 * pitch);
  drawPrintLine(c, pitch);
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
    const turns = Math.max(0.001, END.turns * k ** 1.1);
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
    // The picture stays on the bend at first and slides to the middle of the
    // spiral once that is small enough to fit.
    const c1 = inOut(clamp((turns - 0.7) / 1.9, 0, 1));
    return {
      at, R, len, turns,
      cx: 0,
      cy: m * c1,
    };
  };

  // Surface at radius r round the line from u0 to u1.
  const fill = (geo, s, u0, u1, r, v0, v1, roll) => {
    const { segs, radial } = geo.userData;
    const pos = geo.attributes.position.array;
    const nor = geo.attributes.normal.array;
    let k = 0;
    for (let i = 0; i <= segs; i += 1) {
      const q = s.at(lerp(u0, u1, i / segs));
      for (let j = 0; j <= radial; j += 1) {
        const a = lerp(v0, v1, j / radial) * TAU + roll; // 0 faces +Z, then up
        const up = Math.sin(a);
        nor[k] = -q.ty * up;
        nor[k + 1] = q.tx * up;
        nor[k + 2] = Math.cos(a);
        pos[k] = q.x - s.cx + nor[k] * r;
        pos[k + 1] = q.y - s.cy + nor[k + 1] * r;
        pos[k + 2] = nor[k + 2] * r;
        k += 3;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  };

  const end = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const set = (k, roll, shown = 1) => {
    const s = shape(k);
    fill(skin.geometry, s, 0, 1, s.R, -0.5, 0.5, roll);
    dress(skin.material, k);
    [skin, ...caps, ...plugs].forEach((o) => fade(o, shown));
    [...caps, ...plugs].forEach((cap, n) => {
      const i = n % 2;
      cap.visible = n > 1 === k > 0.6;
      const q = s.at(i);
      placeCap(cap, end.set(q.x - s.cx, q.y - s.cy, 0), dir.set(q.tx, q.ty, 0).multiplyScalar(i ? 1 : -1));
      cap.scale.setScalar(s.R);
    });
    const letters = lerp(0.105, 0.27, k); // print height as a share of the way round
    const share = (letters * TAU * s.R * canvas.width) / canvas.height / s.len;
    const off = 0.055 * (1 - k); // on the coil the print faces us
    prints.forEach((m, i) => {
      const on = i < 3 ? 1 : seg(k, 0.8, 1);
      m.visible = on > 0;
      m.material.opacity = on * shown;
      m.material.userData.gain.value = lerp(1, 3.2, k);
      if (on) fill(m.geometry, s, PRINTS[i] - share / 2, PRINTS[i] + share / 2, s.R * 1.003, off - letters / 2, off + letters / 2, roll);
    });
  };
  return { group, set, skin };
};

/* ---------- PT mark, cut from the site's logo file ----------
   Its alpha is blurred a little and traced where it crosses one half, which
   gives smooth outlines finer than its pixels; then extruded with a bevel. */
const traceMark = (img) => {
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
  return { loops, height: h };
};

const buildMark = (img, maxAniso) => {
  const { loops, height } = traceMark(img);
  const px = height / 192; // the bevel below is in 192nds of the height
  const within = (p, poly) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
      const a = poly[i];
      const b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  };
  const depth = loops.map((l, i) => loops.filter((o, j) => j !== i && within(l[0], o)).length);
  const shapes = [];
  loops.forEach((l, i) => {
    if (depth[i] % 2) return;
    const s = new THREE.Shape(l);
    loops.forEach((o, j) => {
      if (depth[j] === depth[i] + 1 && within(o[0], l)) s.holes.push(new THREE.Path(o));
    });
    shapes.push(s);
  });
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 16 * px,
    bevelEnabled: true,
    bevelThickness: 2.2 * px,
    bevelSize: 1.5 * px,
    bevelOffset: -1.2 * px,
    bevelSegments: 6,
  });
  geo.center();
  geo.scale(1 / height, 1 / height, 1 / height);
  const mat = copperMaterial(true, maxAniso, COPPER_TUBE);
  mat.map = null;
  mat.roughnessMap = null;
  mat.color.set(FINISHES.hard.color);
  mat.roughness = 0.17;
  return new THREE.Mesh(geo, mat);
};

/* Where each fitting hangs: wide frame, then tall frame. x, y, z, size,
   then its turn (x, y, z) and how fast it tumbles. */
const FITTINGS = [
  { type: "tee", wide: [1.75, 0.35, 0.8, 0.9], tall: [0.35, 0.1, 0.6, 0.72], turn: [0.42, -0.6, 0.12], spin: [0.1, 0.34, 0.05] },
  { type: "elbow90", wide: [-6.6, 0.1, 1.2, 0.86], tall: [-2.5, 2.3, 0.2, 0.62], turn: [0.5, 0.62, -0.35], spin: [0.12, 0.3, -0.1] },
  { type: "ubend", wide: [-3.0, 0.9, -2.6, 1.0], tall: [1.9, 2.7, -2.4, 0.74], turn: [0.35, 0.4, Math.PI + 0.12], spin: [0.1, -0.3, 0.06] },
  { type: "reducer", wide: [-2.35, -1.6, 2.4, 0.6], tall: [-1.8, -2.2, 1.2, 0.56], turn: [1.05, 0.5, -0.7], spin: [0.22, 0.2, 0.18] },
  { type: "elbow45", wide: [7.1, 0.75, 0.4, 0.9], tall: [2.5, -2.2, 0.2, 0.66], turn: [0.3, -0.5, 0.35], spin: [-0.1, 0.32, 0.12] },
  { type: "coupling", wide: [4.7, -1.7, 2.2, 0.55], tall: [-3.2, 0.1, -1.0, 0.58], turn: [0.62, 0.3, 0.35], spin: [0.24, -0.2, 0.1] },
];

export async function makeFilm(width, height, samples = 12) {
  const img = new Image();
  img.src = markUrl;
  await img.decode();
  const tall = width / height < 1.3;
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
  const cam1 = track(
    tall
      ? [
          [0, -18.6, 1.5, 8.5, -16.2, 0, 0, -0.3],
          [1.5, -10.5, 1.0, 8.5, -8.0, 0, 0, -0.36],
          [2.9, -1.5, 0.4, 10, -0.3, 0, 0, -0.2],
          [4.2, 0, 0.2, 16.5, 0, 0, 0, 0],
          [4.6, 0, 0, 18, 0, 0, 0, 0],
          [5.1, 0, 0, 21.5, 0, 0, 0, 0],
          [7.4, 0, 0, 21, 0, 0, 0, 0],
        ]
      : [
          [0, -17.8, 1.3, 7.2, -14.4, 0, 0, -0.05],
          [1.5, -10.5, 1.0, 6.6, -7.2, 0, 0, -0.08],
          [2.9, -1.2, 0.4, 7.6, 0.2, 0, 0, -0.04],
          [4.2, 0, 0.2, 18.5, 0, 0, 0, 0],
          [4.6, 0, 0, 21, 0, 0, 0, 0],
          [5.1, 0, 0, 26, 0, 0, 0, 0],
          [7.4, 0, 0, 25.5, 0, 0, 0, 0],
        ],
  );

  /* Act 2: fittings */
  const D = tall ? 13.5 : 17.5; // how far off they are filmed from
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
  markStage.add(mark);

  applyFinish(scene, finish);
  tube.skin.material.envMap = scene.environment;
  mark.material.envMap = scene.environment;
  mark.material.envMapIntensity = finish.envIntensity;
  mark.material.envMapRotation.x = -0.6; // so its flat face shows deep copper, not the lights

  const pose = (time) => {
    const t = clamp(time, 0, DURATION) * SPEED;

    tubeStage.visible = t < DIVE[1];
    if (tubeStage.visible) {
      const k = inOut(seg(t, ...WIND));
      const near = in3(seg(t, ...DIVE)) * 30;
      tube.set(k, (0.55 - 0.22 * (t + 1)) * (1 - k), 1 - inOut(seg(near, 3, 18)));
      tube.group.rotation.z = -inOut(seg(t, WIND[0], DIVE[1] + 1.2)) * 6.4;
      tube.group.position.z = near;
      film(tubeStage, cam1(t));
    }

    fitStage.visible = t > FIT[0] && t < FIT[1];
    if (fitStage.visible) {
      const a = seg(t, FIT[0], FIT[0] + 1.5);
      const drift = (t - 8.1) * 0.34;
      fade(fitStage, 1 - inOut(seg(t, 9.1, 9.5)));
      film(fitStage, [drift * 1.3, 0.35 - drift * 0.2, D, drift * 0.35, 0, 0, drift * 0.03]);
      fits.forEach((f, i) => {
        const [x, y, z, size] = f.place;
        const come = 1 - out3(seg(t, FIT[0] + i * 0.05, FIT[0] + 1.35 + i * 0.05));
        const go = in3(seg(t, 8.75 + i * 0.045, 9.5 + i * 0.045));
        const open = 1 - come * 0.75 + go * 0.9;
        f.slot.position.set(x * open, y * open + go * 2, z - come * 46 + go * (D + 2 - z));
        f.slot.scale.setScalar(size * Math.min(1, a * 4));
        const s = t - 8;
        f.slot.rotation.set(f.turn[0] + f.spin[0] * s + come * 1.4, f.turn[1] + f.spin[1] * s + come * 2.4, f.turn[2] + f.spin[2] * s + go * 0.8);
        f.slot.visible = f.slot.position.z < D;
      });
    }

    markStage.visible = t > MARK[0];
    if (markStage.visible) {
      film(markStage, [0, 0, 11, 0, 0, 0, 0]);
      const come = 1 - out3(seg(t, ...MARK));
      mark.scale.setScalar(22 * Math.tan((camera.fov * Math.PI) / 360) * zone * (tall ? 0.66 : 0.8));
      // Phones: the leg of the P is left of the mark's middle, which shows right
      // above the centred heading; this splits the difference.
      mark.position.x = tall ? 0.025 * mark.scale.x : 0;
      mark.position.z = -come * 60;
      mark.rotation.set(0, -come * 3.4, 0); // rests square to us
    }
  };

  /* ---------- Averaging many draws ---------- */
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
      e[9] += ((halton(i + 1, 3) - 0.5) * 2) / height - (1 - zone); // aimed at the middle of the zone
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

  return { canvas: renderer.domElement, render };
}
