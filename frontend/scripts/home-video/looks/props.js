/**
 * What the dark looks are built from: copper tubes as they really are (cut
 * ends, a very slight bow, ink that is part of the surface) and the plain
 * industrial surfaces round them. The copper is the website's own material.
 */
import * as THREE from "three/webgpu";
import { PhysicalCamera } from "three-gpu-pathtracer/src/objects/PhysicalCamera.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COPPER_TUBE, copperMaterial, drawPrintLine, printCols } from "../../../src/components/product3d/copperScene.js";

export const TAU = Math.PI * 2;
export const { lerp, clamp, smoothstep } = THREE.MathUtils;

/* The same picture every time: Math.random is replaced while a look is made. */
export const seeded = (seed) => {
  let s = seed;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* ---------- Surfaces ---------- */
/* Noise that repeats at the edges: `size` square, `cells` lumps across. */
const lumps = (size, cx, cy = cx) => {
  const g = Float32Array.from({ length: cx * cy }, Math.random);
  const f = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = (y / size) * cy;
    const y0 = Math.floor(v);
    const fy = (v - y0) ** 2 * (3 - 2 * (v - y0));
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * cx;
      const x0 = Math.floor(u);
      const fx = (u - x0) ** 2 * (3 - 2 * (u - x0));
      const at = (i, j) => g[(j % cy) * cx + (i % cx)];
      f[y * size + x] = lerp(lerp(at(x0, y0), at(x0 + 1, y0), fx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx), fy);
    }
  }
  return f;
};
const layers = (size, first, count, fall = 0.5) => {
  const f = new Float32Array(size * size);
  let a = 1;
  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    const l = lumps(size, first * 2 ** i);
    for (let k = 0; k < f.length; k += 1) f[k] += l[k] * a;
    sum += a;
    a *= fall;
  }
  return f.map((v) => v / sum);
};
const texture = (size, rgb, colour = false) => {
  const data = new Uint8Array(size * size * 4);
  for (let k = 0; k < size * size; k += 1) {
    const c = rgb(k);
    data[k * 4] = clamp(c[0], 0, 1) * 255;
    data[k * 4 + 1] = clamp(c[1], 0, 1) * 255;
    data[k * 4 + 2] = clamp(c[2], 0, 1) * 255;
    data[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
const relief = (size, f, strength) =>
  texture(size, (k) => {
    const x = k % size;
    const y = (k - x) / size;
    const at = (i, j) => f[((j + size) % size) * size + ((i + size) % size)];
    const n = new THREE.Vector3((at(x - 1, y) - at(x + 1, y)) * strength, (at(x, y - 1) - at(x, y + 1)) * strength, 1).normalize();
    return [n.x / 2 + 0.5, n.y / 2 + 0.5, n.z / 2 + 0.5];
  });
const grey = (v, warm = 0) => [v * (1 + warm), v, v * (1 - warm)];
const made = (o, repeat) => {
  const m = new THREE.MeshStandardMaterial(o);
  [m.map, m.roughnessMap, m.normalMap].forEach((t) => t?.repeat.set(...repeat));
  return m;
};

/* Cast concrete: cloudy, with air holes and a little grit. */
export const concrete = (repeat = [1, 1], tone = 0.34) => {
  const size = 1024;
  const cloud = layers(size, 3, 6, 0.6);
  const grit = layers(size, 128, 3, 0.7);
  const f = cloud.map((v, k) => v * 0.5 + grit[k] * 0.28);
  const holes = new Float32Array(size * size);
  for (let i = 0; i < 420; i += 1) {
    const [cx, cy, r] = [Math.random() * size, Math.random() * size, 0.8 + Math.random() ** 5 * 6];
    for (let y = -8; y <= 8; y += 1) {
      for (let x = -8; x <= 8; x += 1) {
        const d = clamp((r - Math.hypot(x, y)) / 1.4 + 0.5, 0, 1);
        const k = ((Math.floor(cy) + y + size) % size) * size + ((Math.floor(cx) + x + size) % size);
        holes[k] = Math.max(holes[k], d);
      }
    }
  }
  const height = f.map((v, k) => v - holes[k] * 0.35);
  return made(
    {
      map: texture(size, (k) => grey((tone + (cloud[k] - 0.5) * 0.42 + (grit[k] - 0.5) * 0.1) * (1 - holes[k] * 0.6), 0.025), true),
      roughnessMap: texture(size, (k) => [1, 0.72 + (cloud[k] - 0.4) * 0.5, 0]),
      roughness: 1,
      metalness: 0,
      normalMap: relief(size, height, 2.6),
    },
    repeat,
  );
};

/* Bare machine steel: turned or ground one way, smudged, not polished. */
export const steel = (repeat = [1, 1], { tone = 0.5, rough = 0.34, along = true } = {}) => {
  const size = 1024;
  const lines = along ? lumps(size, 4, 512) : lumps(size, 512, 4);
  const cloud = layers(size, 4, 5, 0.6);
  return made(
    {
      map: texture(size, (k) => grey(tone * (0.72 + cloud[k] * 0.45 + (lines[k] - 0.5) * 0.12), 0.012), true),
      roughnessMap: texture(size, (k) => [1, clamp(rough + (cloud[k] - 0.5) * 0.5 + (lines[k] - 0.5) * 0.16, 0.1, 1), 1]),
      roughness: 1,
      metalness: 1,
      normalMap: relief(size, lines.map((v, k) => v * 0.7 + cloud[k] * 0.6), 0.5),
    },
    repeat,
  );
};

/* Old machine paint, worn to primer and steel in places. */
export const paint = (colour, repeat = [1, 1], wear = 0.5) => {
  const size = 1024;
  const cloud = layers(size, 4, 6, 0.62);
  const spots = layers(size, 24, 4, 0.7);
  const peel = layers(size, 200, 2);
  const c = new THREE.Color(colour).convertLinearToSRGB();
  const bare = cloud.map((v, k) => smoothstep(v * 0.6 + spots[k] * 0.6, 0.82 - wear * 0.1, 0.86 - wear * 0.1));
  return made(
    {
      map: texture(
        size,
        (k) => {
          const s = 0.82 + (cloud[k] - 0.5) * 0.6;
          return [c.r, c.g, c.b].map((v) => lerp(v * s, 0.3 * s, bare[k]));
        },
        true,
      ),
      roughnessMap: texture(size, (k) => [1, 0.4 + (cloud[k] - 0.5) * 0.45 + bare[k] * 0.2, 0]),
      roughness: 1,
      metalness: 0,
      normalMap: relief(size, peel.map((v, k) => v * 0.16 - bare[k] * 0.4), 1.1),
    },
    repeat,
  );
};

/* ---------- Copper tube along X ---------- */
let copperAcross = null;
export const copper = () => {
  copperAcross ||= copperMaterial(true, 8, COPPER_TUBE);
  copperAcross.side = THREE.DoubleSide;
  return copperAcross;
};
let ink = null;
let inkRatio = 0;
const inkMaterial = () => {
  if (ink) return ink;
  const pitch = 16;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(printCols() * pitch * 1.04);
  canvas.height = 11 * pitch;
  const c = canvas.getContext("2d");
  c.translate(printCols() * pitch * 0.02, 2 * pitch);
  drawPrintLine(c, pitch);
  // Its shape only: the ink itself is matt and near black, as on the tubes.
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  inkRatio = canvas.width / canvas.height;
  ink = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, metalness: 0, color: "#777777" });
  return ink;
};

/* Skin of radius r round a line at(u) -> { p, t }, u from 0 to 1. v = 0 faces `face`. */
export const skin = (at, r, segs, radial, { v0 = 0, v1 = 1, face = new THREE.Vector3(0, 0, 1), inside = false } = {}) => {
  const geo = new THREE.BufferGeometry();
  const pos = [];
  const nor = [];
  const uv = [];
  const index = [];
  const F = new THREE.Vector3();
  const U = new THREE.Vector3();
  const N = new THREE.Vector3();
  for (let i = 0; i <= segs; i += 1) {
    const u = i / segs;
    const { p, t } = at(u);
    F.copy(face).addScaledVector(t, -face.dot(t)).normalize();
    U.crossVectors(F, t);
    const R = typeof r === "function" ? r(u) : r;
    for (let j = 0; j <= radial; j += 1) {
      const a = lerp(v0, v1, j / radial) * TAU;
      N.set(0, 0, 0).addScaledVector(F, Math.cos(a)).addScaledVector(U, Math.sin(a));
      pos.push(p.x + N.x * R, p.y + N.y * R, p.z + N.z * R);
      if (inside) N.negate();
      nor.push(N.x, N.y, N.z);
      uv.push(u, j / radial);
      if (i < segs && j < radial) {
        const k = i * (radial + 1) + j;
        const q = k + radial + 1;
        if (inside) index.push(k, k + 1, q, q, k + 1, q + 1);
        else index.push(k, q, k + 1, q, q + 1, k + 1);
      }
    }
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
};

const WALL = 0.9; // bore, as a share of the outside
/* A drawn tube from x0 to x1. prints: x of the middle of each print. turn: how
   far round the print sits from +Z, in turns (positive is up). */
export const tube = (x0, x1, { prints = [], turn = 0, letters = 0.125, bow = 0.03, mat = null } = {}) => {
  const group = new THREE.Group();
  const len = x1 - x0;
  const [a, b, c, d] = Array.from({ length: 4 }, () => Math.random() * TAU);
  const wave = 26 + Math.random() * 14;
  const at = (u) => {
    const x = lerp(x0, x1, u);
    const k = TAU / wave;
    const y = bow * Math.sin(x * k + a) + bow * 0.12 * Math.sin(x * k * 5.3 + b);
    const z = bow * Math.sin(x * k * 0.8 + c) + bow * 0.12 * Math.sin(x * k * 4.7 + d);
    const dy = bow * k * Math.cos(x * k + a) + bow * 0.64 * k * Math.cos(x * k * 5.3 + b);
    const dz = bow * 0.8 * k * Math.cos(x * k * 0.8 + c) + bow * 0.56 * k * Math.cos(x * k * 4.7 + d);
    return { p: new THREE.Vector3(x, y, z), t: new THREE.Vector3(1, dy, dz).normalize() };
  };
  const m = mat || copper();
  const segs = Math.ceil(len * 2.5);
  const spin = Math.random(); // each tube shows another part of its drawing lines
  const outer = new THREE.Mesh(skin(at, 1, segs, 160, { v0: spin, v1: spin + 1 }), m);
  const bore = new THREE.Mesh(skin(at, WALL, 60, 96, { inside: true }), m); // real light darkens it by itself
  group.add(outer, bore);
  // Cut ends: a flat ring with its sharp edges just taken off.
  [0, 1].forEach((u) => {
    const { p, t } = at(u);
    const e = 0.018;
    const pts = [[WALL, 0], [WALL + e, e], [1 - e, e], [1, 0]].map(([r, y]) => new THREE.Vector2(r, y));
    const ring = new THREE.Mesh(new THREE.LatheGeometry(pts, 128), m);
    ring.material.side = THREE.DoubleSide;
    ring.position.copy(p);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t.clone().multiplyScalar(u ? 1 : -1));
    group.add(ring);
  });
  const mark = inkMaterial();
  const long = letters * TAU * inkRatio;
  prints.forEach((x) => {
    const from = (x - long / 2 - x0) / len;
    const to = (x + long / 2 - x0) / len;
    if (from < 0 || to > 1) return;
    group.add(new THREE.Mesh(skin((u) => at(lerp(from, to, u)), 1.0015, Math.ceil(long * 2.5), 24, { v0: turn - letters / 2, v1: turn + letters / 2 }), mark));
  });
  group.userData.at = at;
  return group;
};
export const printLength = (letters) => {
  inkMaterial();
  return letters * TAU * inkRatio;
};

/* ---------- Parts ---------- */
export const box = (w, h, d, mat, r = 0.06) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
export const lathe = (pts, mat, n = 128) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), mat);
/* Hex bolt head on a washer, pointing up +Y; r is half the width across flats. */
export const bolt = (r, mat) => {
  const g = new THREE.Group();
  const shape = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i / 6) * TAU) * r * 1.1, Math.sin((i / 6) * TAU) * r * 1.1)));
  const head = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: r * 0.9, bevelEnabled: true, bevelSize: r * 0.07, bevelThickness: r * 0.12, bevelSegments: 3 }), mat);
  head.rotation.x = -Math.PI / 2;
  head.position.y = r * 0.3;
  g.add(head, lathe([[0, r * 0.24], [r * 1.7, r * 0.24], [r * 1.78, r * 0.17], [r * 1.78, 0]], mat, 64));
  g.rotation.y = Math.random() * TAU;
  const wrap = new THREE.Group();
  wrap.add(g);
  return wrap;
};

/* Pipe clamp round a tube along X at the origin, bolted to a plate behind it. */
export const clamp2 = (mat, back) => {
  const g = new THREE.Group();
  const w = 0.42;
  const ring = lathe([[1.015, -w], [1.13, -w], [1.17, -w + 0.04], [1.17, w - 0.04], [1.13, w], [1.015, w], [1.015, -w]], mat);
  ring.rotation.z = Math.PI / 2;
  g.add(ring);
  [1, -1].forEach((side) => {
    [0.09, -0.09].forEach((z) => {
      const ear = box(w * 2, 0.85, 0.12, mat, 0.03);
      ear.position.set(0, side * 1.5, z);
      g.add(ear);
    });
    const b = bolt(0.2, mat);
    b.rotation.x = Math.PI / 2;
    b.position.set(0, side * 1.58, 0.15);
    g.add(b);
  });
  const stem = lathe([[0.24, -back], [0.24, -1.1]], mat, 48);
  stem.rotation.x = Math.PI / 2;
  g.add(stem);
  return g;
};
/* Slotted steel channel, `h` tall, its open side facing +Z, back at z = 0. */
export const channel = (h, mat) => {
  const g = new THREE.Group();
  const [w, d, t] = [2.1, 1.05, 0.13];
  const o = new THREE.Shape();
  [[-w / 2, 0], [w / 2, 0], [w / 2, d], [w * 0.24, d], [w * 0.24, d - 0.34], [w * 0.24 + t, d - 0.34], [w * 0.24 + t, d - t], [w / 2 - t, d - t], [w / 2 - t, t],
    [-w / 2 + t, t], [-w / 2 + t, d - t], [-w * 0.24 - t, d - t], [-w * 0.24 - t, d - 0.34], [-w * 0.24, d - 0.34], [-w * 0.24, d], [-w / 2, d]].forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y)));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(o, { depth: h, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), mat);
  m.rotation.x = -Math.PI / 2; // profile depth (its y) must come out towards +Z
  m.scale.y = -1;
  m.position.y = -h / 2;
  g.add(m);
  return g;
};
/* A copy of a fitting from the 3D viewer, its flat print made a real ink. */
export const realInk = (object) => {
  object.traverse((o) => {
    if (o.isMesh && o.material.isMeshBasicMaterial) {
      o.material = new THREE.MeshStandardMaterial({ map: o.material.map, transparent: true, roughness: 0.6, metalness: 0, color: "#777777" });
      o.material.map.generateMipmaps = false;
      o.material.map.minFilter = THREE.LinearFilter;
    }
  });
  return object;
};
/* The copper with heat in it: glow(u) gives [r, g, b] of light along the tube,
   0 to 1, and power how strong 1 is. */
export const hotCopper = (glow, power) => {
  const n = 1024;
  const data = new Uint8Array(n * 4);
  const c = new THREE.Color();
  for (let i = 0; i < n; i += 1) {
    c.setRGB(...glow((i + 0.5) / n)).convertLinearToSRGB();
    data.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4);
  }
  const map = new THREE.DataTexture(data, n, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const m = copper().clone();
  m.emissive.set("#ffffff");
  m.emissiveMap = map;
  m.emissiveIntensity = power;
  return m;
};

/* ---------- Light and camera ---------- */
/* A lit panel w by h at `at`, facing `to`. */
export const panel = (scene, colour, strength, w, h, at, to, seen = false) => {
  const l = new THREE.RectAreaLight(colour, strength, w, h);
  l.position.set(...at);
  l.lookAt(...to);
  l.visibleToCameraRays = seen;
  scene.add(l);
  return l;
};
export const lens = (aspect, fov, at, to, roll = 0) => {
  const c = new THREE.PerspectiveCamera(fov, aspect, 0.05, 500);
  c.position.set(...at);
  c.lookAt(...to);
  c.rotateZ(roll);
  return c;
};
/* A lens that blurs what is far from `sharp`; open is the opening's radius. */
export const softLens = (aspect, fov, at, to, sharp, open) => {
  const c = new PhysicalCamera(fov, aspect, 0.05, 500);
  c.position.set(...at);
  c.lookAt(...to);
  c.focusDistance = new THREE.Vector3(...sharp).sub(c.position).dot(new THREE.Vector3(...to).sub(c.position).normalize());
  c.bokehSize = open * 2000;
  c.apertureBlades = 7;
  return c;
};
export const darkRoom = (glow = 0.004) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);
  const env = new THREE.DataTexture(new Float32Array([glow, glow * 1.1, glow * 1.3, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType);
  env.mapping = THREE.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  scene.environment = env;
  return scene;
};
