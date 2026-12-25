/**
 * What the home page film options share: the studio (light, camera, frame
 * averaging), a copper tube that follows any line, and the full logo.
 *
 * The films themselves are in films/. Two rules keep them looking right at
 * every screen size: nothing touches the edge of the frame, so nothing is cut
 * off, and the background is pure white, so the frame itself is invisible.
 */
import * as THREE from "three";
import {
  BORE,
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
} from "../../src/components/product3d/copperScene.js";
import logoUrl from "./logo.png";

export const TAU = Math.PI * 2;
export const { lerp, clamp } = THREE.MathUtils;
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const inOut = (x) => x * x * x * (x * (6 * x - 15) + 10);
export const out3 = (x) => 1 - (1 - x) ** 3;
export const in3 = (x) => x * x * x;

/* Smooth curve through keys [time, ...values] (monotone in time, no stops at
   the keys). */
export const track = (keys) => (t) => {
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

/* The ink is a little see-through. On the site that is mixed after the tone
   curve; here it is mixed before it, where a bright reflection would shine
   through and wash out part of a letter. So here the ink is solid, and its
   dark grey is given as it must be for the tone curve to leave it that grey. */
export const solidInk = (material) => {
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\n diffuseColor.a = opacity * min(1.0, sampledDiffuseColor.a * 1.14); diffuseColor.rgb = vec3(0.06, 0.055, 0.05);",
    );
  };
  return material;
};

/* ---------- A copper tube along any line ----------
   set(path, options) lays it along path: { at(u), R, len }, where at gives a
   point and direction { x, y, z, tx, ty, tz } for u from 0 to 1. The print
   faces +Z. Ends are open and hollow, or closed with the yellow caps. */
export const buildSweptTube = (maxAniso, { segs = 1300, prints: marks = [0.5], printSegs = 240, caps: capped = true, mats = null, shade = null } = {}) => {
  const group = new THREE.Group();
  const add = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const m = mats || tubeMats(maxAniso);
  const skin = add(grid(segs, 64), shade ? m.skin.clone() : m.skin);
  if (shade) {
    skin.material.vertexColors = true;
    skin.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(skin.geometry.attributes.position.count * 3), 3));
  }
  const caps = capped ? [buildCap(1), buildCap(1)] : [];
  if (capped) group.add(...caps);
  const bores = capped ? [] : [add(grid(24, 64), m.bore), add(grid(24, 64), m.bore)];
  const rims = capped ? [] : [0, 1].map(() => add(new THREE.RingGeometry(WALL, 1, 96, 1), m.rim));
  const prints = marks.map(() => {
    const p = add(grid(segs > 10 ? printSegs : 2, 12), solidInk(m.print.clone()));
    p.renderOrder = 2;
    return p;
  });

  const F = new THREE.Vector3();
  const U = new THREE.Vector3();
  const T = new THREE.Vector3();
  // Surface at radius r round the line from u0 to u1. path.swell(u), where
  // there is one, makes it wider along the way, as at a fitting's sockets.
  const fill = (geo, path, u0, u1, r0, v0, v1, roll) => {
    const { segs: n, radial } = geo.userData;
    const pos = geo.attributes.position.array;
    const nor = geo.attributes.normal.array;
    const col = geo.attributes.color?.array;
    let k = 0;
    for (let i = 0; i <= n; i += 1) {
      const u = lerp(u0, u1, i / n);
      const q = path.at(u);
      const r = path.swell ? r0 * path.swell(u) : r0;
      const lean = path.swell ? (r0 * (path.swell(u + 1e-3) - path.swell(u - 1e-3))) / (2e-3 * path.len) : 0;
      T.set(q.tx, q.ty, q.tz || 0);
      F.set(0, 0, 1).addScaledVector(T, -T.z).normalize();
      U.crossVectors(F, T);
      for (let j = 0; j <= radial; j += 1) {
        const a = lerp(v0, v1, j / radial) * TAU + roll; // 0 faces +Z, then up
        const up = Math.sin(a);
        const out = Math.cos(a);
        nor[k] = U.x * up + F.x * out;
        nor[k + 1] = U.y * up + F.y * out;
        nor[k + 2] = U.z * up + F.z * out;
        pos[k] = q.x + nor[k] * r;
        pos[k + 1] = q.y + nor[k + 1] * r;
        pos[k + 2] = (q.z || 0) + nor[k + 2] * r;
        if (lean) {
          const l = Math.hypot(1, lean);
          nor[k] = (nor[k] - T.x * lean) / l;
          nor[k + 1] = (nor[k + 1] - T.y * lean) / l;
          nor[k + 2] = (nor[k + 2] - T.z * lean) / l;
        }
        if (col) shade(col, k, q, up, out);
        k += 3;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    if (col) geo.attributes.color.needsUpdate = true;
  };

  const end = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const front = new THREE.Vector3(0, 0, 1);
  /* letters: height of the print as a share of the way round. mid: where
     round the tube it sits. show(i): how strongly print i shows. */
  const set = (path, { roll = 0, letters = 0.125, mid = 0, show = () => 1 } = {}) => {
    const { R, len } = path;
    fill(skin.geometry, path, 0, 1, R, -0.5, 0.5, roll);
    [0, 1].forEach((i) => {
      const q = path.at(i);
      end.set(q.x, q.y, q.z || 0);
      dir.set(q.tx, q.ty, q.tz || 0).multiplyScalar(i ? 1 : -1);
      if (capped) {
        placeCap(caps[i], end, dir);
        caps[i].scale.setScalar(R);
      } else {
        rims[i].position.copy(end);
        rims[i].quaternion.setFromUnitVectors(front, dir);
        rims[i].scale.setScalar(R * (path.swell ? path.swell(i) : 1));
        const deep = Math.min(0.5, (12 * R) / len);
        fill(bores[i].geometry, path, i ? 1 - deep : 0, i ? 1 : deep, R * WALL, -0.5, 0.5, 0);
      }
    });
    const share = (letters * TAU * R * m.printRatio) / len;
    prints.forEach((p, i) => {
      p.material.opacity = show(i);
      p.visible = p.material.opacity > 0;
      if (p.visible) fill(p.geometry, path, marks[i] - share / 2, marks[i] + share / 2, R * 1.004, mid - letters / 2, mid + letters / 2, roll);
    });
  };
  // The line as points, for the camera to frame.
  const points = (path, n = 160) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const q = path.at(i / n);
      return new THREE.Vector3(q.x, q.y, q.z || 0);
    });
  return { group, set, points };
};

const WALL = 0.86; // bore, as a share of the outside
export const tubeMats = (maxAniso) => {
  const pitch = 16;
  const lineLen = printCols() * pitch;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(lineLen * 1.04);
  canvas.height = 11 * pitch;
  const c = canvas.getContext("2d");
  c.translate(lineLen * 0.02, 2 * pitch);
  drawPrintLine(c, pitch);
  const rim = copperMaterial(false, maxAniso, COPPER_TUBE);
  return {
    skin: copperMaterial(true, maxAniso, COPPER_TUBE),
    rim,
    bore: new THREE.MeshStandardMaterial({ color: BORE, metalness: 1, roughness: 0.55, envMapIntensity: 0.32, side: THREE.BackSide }),
    print: printMaterial(canvas, maxAniso),
    printRatio: canvas.width / canvas.height,
  };
};

/* Straight along X. */
export const straight = (len, R) => ({ R, len, at: (u) => ({ x: (u - 0.5) * len, y: 0, tx: 1, ty: 0 }) });

/* A straight tube that winds into a flat coil as k goes from 0 to 1.
   Always an Archimedean spiral of some number of turns and length: with
   almost no turns that is a straight tube. Turns are never closer than the
   pitch, so the tube cannot cut through itself on the way. */
const PITCH = 2.05; // in tube radii
export const winding = (k, { len: len0, R: R0 = 1, turns: turns1 = 7, R1 = 0.26, r0 = 2.4 }) => {
  const len1 = TAU * turns1 * (r0 + (turns1 * R1 * PITCH) / 2);
  const turns = Math.max(0.001, turns1 * k ** 1.1);
  const len = Math.exp(lerp(Math.log(len0), Math.log(len1), k * k));
  const R = Math.exp(lerp(Math.log(R0), Math.log(R1), Math.min(1, k * 1.4)));
  const p = R * PITCH;
  const m = len / (TAU * turns);
  const a0 = -Math.PI * turns;
  const at = (u) => {
    const a = lerp(a0, -a0, u);
    const r = m + (p * a) / TAU;
    const dr = p / TAU;
    const tx = r * Math.cos(a) + dr * Math.sin(a);
    const ty = r * Math.sin(a) - dr * Math.cos(a);
    const l = Math.hypot(tx, ty);
    return { x: r * Math.sin(a), y: m - r * Math.cos(a), tx: tx / l, ty: ty / l };
  };
  return { at, R, len };
};
/* Where the print sits along it. The first two are on the straight tube; the
   coil is far longer, and the rest fade in on it as it winds. */
export const COIL_PRINTS = [0.27, 0.73, 0.045, 0.155, 0.385, 0.5, 0.615, 0.845, 0.95];

/* ---------- Full logo, cut from the logo file ----------
   Its alpha is traced where it crosses one half, which gives outlines finer
   than its pixels; then extruded with a bevel. */
const traceLogo = (img) => {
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
  const f = new Float32Array(gw * gh);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) f[(y + P) * gw + x + P] = data[(y * w + x) * 4 + 3] / 255;
  }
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
    for (let pass = 0; pass < 2; pass += 1) {
      const src = loop;
      loop = src.map((p, i) => {
        const a = src[(i + src.length - 1) % src.length];
        const b = src[(i + 1) % src.length];
        return new THREE.Vector2(p.x / 2 + (a.x + b.x) / 4, p.y / 2 + (a.y + b.y) / 4);
      });
    }
    loops.push(loop);
  }
  return { loops, width: w, height: h };
};

/* A piece turning and growing into its place as e goes from 0 to 1. */
export const arrive = ({ group }, e, turn) => {
  group.visible = e > 0.02;
  group.scale.setScalar(Math.max(e, 0.02));
  group.rotation.y = (1 - e) * turn;
};

const hungFromMiddle = (mesh) => {
  mesh.geometry.computeBoundingBox();
  const at = mesh.geometry.boundingBox.getCenter(new THREE.Vector3());
  const size = mesh.geometry.boundingBox.getSize(new THREE.Vector3());
  mesh.geometry.translate(-at.x, -at.y, -at.z);
  const wrap = new THREE.Group();
  wrap.add(mesh);
  wrap.position.copy(at);
  return { wrap, size };
};

export const buildLogo = (img, maxAniso) => {
  const { loops, width, height } = traceLogo(img);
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
  // One unit wide, its face at z = 0 and its middle at the origin.
  const extrude = (what) => {
    const geo = new THREE.ExtrudeGeometry(what, {
      depth: 24,
      bevelEnabled: true,
      bevelThickness: 1.6,
      bevelSize: 1.1,
      bevelOffset: -1,
      bevelSegments: 4,
    });
    geo.translate(0, 0, -25.6);
    geo.scale(1 / width, 1 / width, 1 / width);
    return geo;
  };
  const mat = copperMaterial(true, maxAniso, COPPER_TUBE);
  mat.map = null;
  mat.roughnessMap = null;
  mat.color.set(FINISHES.hard.color);
  mat.roughness = 0.2;
  const solid = new THREE.Mesh(extrude(shapes), mat);
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  // The logo exactly as printed, laid over the solid one at the very end.
  const flat = new THREE.Mesh(
    new THREE.PlaneGeometry(1, height / width),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  // Undo the darkening of the tone curve below, so the brand colours are exact.
  flat.material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float low = min(outgoingLight.r, min(outgoingLight.g, outgoingLight.b));
      outgoingLight += low < 0.04 ? sqrt(low / 6.25) - low : 0.04;
      #include <opaque_fragment>`,
    );
  };
  flat.renderOrder = 5;
  const group = new THREE.Group();
  group.add(solid, flat);
  /* The same solid in its separate pieces, each hung from its own middle, so
     they can be put together one by one. */
  const pieces = () => {
    const all = shapes.map((shape) => {
      const mesh = new THREE.Mesh(extrude(shape), mat);
      const { wrap, size } = hungFromMiddle(mesh);
      return { group: wrap, at: wrap.position.clone(), size };
    });
    const mark = all.filter((p) => p.at.y > -0.1).sort((a, b) => b.size.y - a.size.y);
    const letters = all.filter((p) => p.at.y <= -0.1).sort((a, b) => a.at.x - b.at.x);
    // The mark's outline is its tallest piece.
    return { outline: mark[0], inner: mark.slice(1), letters };
  };
  return { group, solid, flat, pieces, width, ratio: height / width };
};

/* ---------- The studio ---------- */
/* The dark studio: black all round but for a few lamps, so the copper shows
   long clean highlights with real dark between them. Only the light differs
   from the site's 3D views; the copper is the same. */
const darkRoom = (renderer) => {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.012, 0.014, 0.022);
  const add = (w, h, pos, k, [r, g, b] = [1, 0.95, 0.9]) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r * k, g * k, b * k), side: THREE.DoubleSide }));
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  add(26, 1.5, [0, 8.4, 5.2], 15); // the key: a long strip above and in front
  add(26, 4.6, [0, 0.6, 10], 1.4); // what the side facing us mirrors: the names read on it
  add(26, 0.7, [0, 6, -8], 9, [1, 0.8, 0.62]); // edge light from behind
  add(26, 1.1, [0, -8, 3.5], 1.6, [1, 0.55, 0.3]); // warm light from below
  add(1.6, 9, [-11, 1, 3], 6); // both ends, for what is round
  add(1.6, 9, [11, 2, 1], 3, [0.75, 0.86, 1]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(room, 0.012);
  pmrem.dispose();
  return texture;
};

/* dark: a dark room instead of white. lift: how far the middle of the picture
   is moved up, as a share of its height, to leave room for the page's text. */
export async function createStudio(width, height, { samples = 24, dark = false, lift = 0 } = {}) {
  const img = new Image();
  img.src = logoUrl;
  await img.decode();
  const tall = width / height < 1.3;

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const finish = FINISHES.hard;
  scene.environment = dark ? darkRoom(renderer) : finishEnvironment(renderer, finish);
  scene.environmentIntensity = dark ? 1 : finish.envIntensity;
  const camera = new THREE.PerspectiveCamera(30, width / height, 0.15, dark ? 1200 : 400);

  /* Each act has its own camera. The real one never moves: an act's objects
     hang in a stage that is given the inverse of that act's camera, so two
     acts can overlap in one picture. */
  const stage = () => {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    scene.add(g);
    return g;
  };
  const eye = new THREE.PerspectiveCamera();
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const hang = (g) => {
    eye.updateMatrix();
    g.matrix.copy(eye.matrix).invert();
    g.matrixWorldNeedsUpdate = true;
  };

  /* Turn the camera by yaw, pitch and roll, then put it at the one place from
     which balls of radius R at `points` exactly fill the frame, `margin`
     aside: each side of the view must clear every one. */
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const Z = new THREE.Vector3();
  const film = (g, points, R, [yaw, pitch, roll], margin = 0.93, away = 1) => {
    eye.rotation.set(pitch, yaw, roll, "YXZ");
    eye.updateMatrix();
    eye.matrix.extractBasis(X, Y, Z);
    const ty = half * margin;
    const tx = ty * (width / height);
    const rx = R * Math.hypot(1, tx);
    const ry = R * Math.hypot(1, ty);
    const m = [-Infinity, -Infinity, -Infinity, -Infinity];
    points.forEach((p) => {
      const [x, y, z] = [p.dot(X), p.dot(Y), p.dot(Z)];
      m[0] = Math.max(m[0], x + tx * z + rx);
      m[1] = Math.max(m[1], -x + tx * z + rx);
      m[2] = Math.max(m[2], y + ty * z + ry);
      m[3] = Math.max(m[3], -y + ty * z + ry);
    });
    const z = Math.max((m[0] + m[1]) / (2 * tx), (m[2] + m[3]) / (2 * ty)) * away;
    eye.position.set(0, 0, 0).addScaledVector(X, (m[0] - m[1]) / 2).addScaledVector(Y, (m[2] - m[3]) / 2).addScaledVector(Z, z);
    hang(g);
  };

  /* Swing the studio lights round the products, as orbiting the site's 3D
     viewer does: at some angles a tube seen straight on mirrors the pale
     front wall, at others the deeper copper. */
  const light = (x, y) => scene.environmentRotation.set(x, y, 0);

  /* A plain camera at DIST looking straight on, where the frame is W by H,
     and the size of the finished logo in it: the same in every film. */
  const DIST = 11;
  const H = 2 * DIST * half;
  const W = H * (width / height);
  const front = (g) => {
    eye.position.set(0, 0, DIST);
    eye.rotation.set(0, 0, 0);
    hang(g);
  };
  const logo = buildLogo(img, maxAniso);
  const logoW = Math.min(W * 0.9, (H * 0.86) / logo.ratio);

  /* ---------- Averaging many draws ---------- */
  const type = THREE.HalfFloatType;
  const one = new THREE.WebGLRenderTarget(width, height, { type, samples: 0 });
  const sum = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false });
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = (fragment, extra) =>
    new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, w: { value: 1 }, k: { value: 1 }, dark: { value: dark ? 1 : 0 }, shape: { value: new THREE.Vector3(width / height, lift, 0) } },
      vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform float w; uniform float k; uniform float dark; uniform vec3 shape; varying vec2 q; void main() { ${fragment} }`,
      depthTest: false,
      depthWrite: false,
      ...extra,
    });
  // Each draw gets three's own Neutral tone curve, as on the site, and pure
  // white wherever there is no product, or the dark backdrop.
  const addMat = quad(
    `vec4 s = texture2D(map, q);
    vec3 c = s.rgb;
    float x = min(c.r, min(c.g, c.b));
    c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
    float p = max(c.r, max(c.g, c.b));
    if (p >= 0.76) {
      float n = 1.0 - 0.0576 / (p + 0.24 - 0.76);
      c = mix(vec3(n), c * n / p, 1.0 / (0.15 * (p - n) + 1.0));
    }
    vec2 far = (q - vec2(0.5, 0.52 + shape.y)) * vec2(min(shape.x, 1.4), 1.0);
    float glow = exp(-dot(far, far) * 5.0);
    vec3 back = mix(vec3(1.0), mix(vec3(0.0016, 0.002, 0.0042), vec3(0.012, 0.0155, 0.031), glow), dark);
    gl_FragColor = vec4(mix(back, c, s.a * k) * w, 1.0);`,
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
  );
  const showMat = quad(
    // The dark backdrop gets a very fine grain, or its soft glow would show steps.
    "vec3 c = clamp(texture2D(map, q).rgb / w, 0.0, 1.0); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)) + dark * n * 0.012, 1.0);",
    { blending: THREE.NoBlending },
  );
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat);
  quadScene.add(face);

  /* How strongly the products show: 0 is a white frame. */
  const fade = (k) => {
    addMat.uniforms.k.value = k;
  };

  const halton = (i, b) => {
    let f = 1;
    let r = 0;
    for (let n = i; n > 0; n = Math.floor(n / b)) {
      f /= b;
      r += f * (n % b);
    }
    return r;
  };

  const run = (pose) => {
    applyFinish(scene, finish);
    const render = (time, dt = 0) => {
      renderer.setRenderTarget(sum);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      for (let i = 0; i < samples; i += 1) {
        pose(time + dt * ((i + 0.5) / samples - 0.5));
        camera.updateProjectionMatrix();
        const e = camera.projectionMatrix.elements;
        e[8] += ((halton(i + 1, 2) - 0.5) * 2) / width;
        e[9] += ((halton(i + 1, 3) - 0.5) * 2) / height - 2 * lift;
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
  };

  return { tall, W, H, DIST, half, aspect: width / height, maxAniso, stage, film, front, light, fade, eye, hang, logo, logoW, run };
}
