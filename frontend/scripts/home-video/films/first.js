/**
 * "First version": the whole product on white, over and over.
 *
 *   straight tube -> draws out and winds into a pancake coil -> six fittings
 *   -> PT mark -> back to the tube (seamless loop)
 *
 * render(t) is a pure function of time. The background must stay pure white:
 * the page lays the video straight onto its own white.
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
import { FITTING_TYPES, REST, buildFitting, centred, fittingMats } from "../../../src/components/product3d/fittingsScene.js";
import markUrl from "../../../src/assets/favicon.webp";

export const DURATION = 11;
export const flat = true; // draws itself, without the shared studio

const TAU = Math.PI * 2;
const { lerp, clamp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const inOut = (x) => x * x * x * (x * (6 * x - 15) + 10);
const outBack = (x) => 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2;
const inCubic = (x) => x * x * x;

/* Timeline, seconds */
const WIND = [1.9, 4.5];
const COIL_OUT = [5.6, 6.25];
const FIT_IN = [5.62, 6.85];
const FIT_OUT = [8.1, 8.75];
const LOGO_IN = [8.45, 9.25];
const LOGO_OUT = [9.95, 10.35];
const TUBE_IN = [10.28, 11];

const FRAME_H = 10; // world units in the frame's height
const CENTRE_Y = 0.35;

/* ---------- Tube that winds into a coil ----------
   Always an Archimedean spiral of `turns` turns and length `len`: with almost
   no turns that is a straight tube. Neighbouring turns are never closer than
   the pitch, so the tube cannot cut through itself on the way. */
const START = { len: 11.2, R: 0.5 };
/* The coil has the proportions of the product 3D coil (buildCoil): 14 close
   turns of thin tube, seen square from the front. */
const PITCH = 0.074 / 0.034; // step per turn, in tube radii
const END = { turns: 14, R: 0.0707, r0: (0.0707 * 0.62) / 0.034 };
END.pitch = END.R * PITCH;
END.len = TAU * END.turns * (END.r0 + (END.turns * END.pitch) / 2);

const SEGS = 2600;
const RADIAL = 40;
const PRINTS = [0.5, 0.1, 0.3, 0.7, 0.9]; // one every 10 ft of a 50 ft coil

const grid = (segs, radial) => {
  const geo = new THREE.BufferGeometry();
  const n = (segs + 1) * (radial + 1);
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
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

const buildWindingTube = (maxAniso) => {
  const group = new THREE.Group();
  const skin = new THREE.Mesh(grid(SEGS, RADIAL), copperMaterial(true, maxAniso, COPPER_TUBE));
  skin.frustumCulled = false;
  group.add(skin);

  // One print canvas, shared: dots stay round because the shell's length is
  // set from the canvas proportions.
  const pitch = 14;
  const lineLen = printCols() * pitch;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(lineLen * 1.04);
  canvas.height = 11 * pitch;
  const c = canvas.getContext("2d");
  c.translate(lineLen * 0.02, 2 * pitch);
  drawPrintLine(c, pitch);
  const prints = PRINTS.map(() => {
    const m = new THREE.Mesh(grid(160, 12), printMaterial(canvas, maxAniso));
    m.frustumCulled = false;
    group.add(m);
    return m;
  });

  const caps = [buildCap(1), buildCap(1)];
  const plugs = [buildCap(1, "pu"), buildCap(1, "pu")]; // the coil's own caps
  group.add(...caps, ...plugs);

  const shape = (k) => {
    const turns = Math.max(0.002, END.turns * k ** 1.55);
    const len = Math.exp(lerp(Math.log(START.len), Math.log(END.len), k));
    const R = Math.exp(lerp(Math.log(START.R), Math.log(END.R), k));
    const p = R * PITCH;
    const m = len / (TAU * turns);
    const a0 = -Math.PI * turns; // angle runs a0..-a0, so the middle is at 0
    const at = (u) => {
      const a = lerp(a0, -a0, u);
      const r = m + (p * a) / TAU;
      // Middle of the tube at the origin, running along +X there.
      const x = r * Math.sin(a);
      const y = m - r * Math.cos(a);
      const dr = p / TAU;
      const tx = r * Math.cos(a) + dr * Math.sin(a);
      const ty = r * Math.sin(a) - dr * Math.cos(a);
      const l = Math.hypot(tx, ty);
      return { x, y, tx: tx / l, ty: ty / l };
    };
    // Box of the centre line
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 0; i <= 600; i += 1) {
      const q = at(i / 600);
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
    }
    return { at, R, len, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hx: (x1 - x0) / 2 + R, hy: (y1 - y0) / 2 + R };
  };

  const fill = (geo, s, u0, u1, r, v0, v1) => {
    const { segs, radial } = geo.userData;
    const pos = geo.attributes.position.array;
    const nor = geo.attributes.normal.array;
    let k = 0;
    for (let i = 0; i <= segs; i += 1) {
      const q = s.at(lerp(u0, u1, i / segs));
      for (let j = 0; j <= radial; j += 1) {
        const a = lerp(v0, v1, j / radial) * TAU; // 0 faces +Z, then up
        const up = Math.sin(a);
        const nx = -q.ty * up;
        const ny = q.tx * up;
        const nz = Math.cos(a);
        pos[k] = q.x - s.cx + nx * r;
        pos[k + 1] = q.y - s.cy + ny * r;
        pos[k + 2] = nz * r;
        nor[k] = nx;
        nor[k + 1] = ny;
        nor[k + 2] = nz;
        k += 3;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  };

  // k: 0 straight .. 1 coil. grow: share of the straight tube's length shown.
  const set = (k, grow = 1) => {
    const s = shape(k);
    const u0 = 0.5 - grow / 2;
    const u1 = 0.5 + grow / 2;
    fill(skin.geometry, s, u0, u1, s.R, -0.5, 0.5);
    const letters = lerp(0.17, 0.27, k); // print height as a share of the way round
    const h = letters * TAU * s.R;
    const share = (h * canvas.width) / canvas.height / s.len;
    prints.forEach((m, i) => {
      const on = i === 0 ? 1 : seg(k, 0.8, 1);
      m.visible = on > 0 && grow > share * 1.15;
      m.material.opacity = on * (i === 0 ? seg(grow, share * 1.15, share * 1.6) : 1);
      if (m.visible) fill(m.geometry, s, PRINTS[i] - share / 2, PRINTS[i] + share / 2, s.R * 1.004, -letters / 2, letters / 2);
    });
    dress(skin.material, k);
    [...caps, ...plugs].forEach((cap, n) => {
      const i = n % 2;
      cap.visible = n > 1 === k > 0.6;
      const q = s.at(i ? u1 : u0);
      const d = V(q.tx, q.ty, 0).multiplyScalar(i ? 1 : -1);
      placeCap(cap, V(q.x - s.cx, q.y - s.cy, 0), d);
      cap.scale.setScalar(s.R);
    });
    return s;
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
    for (let x = 0; x < w; x += 1) {
      f[(y + P) * gw + x + P] = data[(y * w + x) * 4 + 3] / 255;
    }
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
    const first = next.keys().next().value;
    let key = first;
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

const buildMark = (maxAniso, img) => {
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
    depth: 12 * px,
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

/* Soft shadow: a blurred ellipse just under the product. */
const buildShadow = () => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 250);
  for (let i = 0; i <= 20; i += 1) g.addColorStop(i / 20, `rgba(70,40,25,${0.3 * (0.5 + 0.5 * Math.cos((Math.PI * i) / 20)) ** 1.6})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
  );
  m.position.set(0, -3.32, -4);
  m.renderOrder = -1;
  return m;
};

export async function makeFilm(outW, outH) {
  const SS = 2; // drawn larger, then scaled down
  const width = outW * SS;
  const height = outH * SS;
  const img = new Image();
  img.src = markUrl;
  await img.decode();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0xffffff, 1);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const finish = FINISHES.hard;
  const scene = new THREE.Scene();
  scene.environment = finishEnvironment(renderer, finish);
  scene.environmentIntensity = finish.envIntensity;

  const camera = new THREE.PerspectiveCamera(18, width / height, 1, 100);
  camera.position.z = FRAME_H / 2 / Math.tan(THREE.MathUtils.degToRad(9));
  if (camera.aspect < 2) camera.zoom = (0.0655 * camera.aspect * 100) / 9.75; // phones: the row of fittings just fits
  camera.updateProjectionMatrix();

  const tube = buildWindingTube(maxAniso);
  const tubeSlot = new THREE.Group();
  tubeSlot.add(tube.group);
  scene.add(tubeSlot);

  const mats = fittingMats(maxAniso);
  const ORDER = ["ubend", "elbow45", "tee", "elbow90", "reducer", "coupling"];
  const fits = ORDER.filter((t) => FITTING_TYPES.includes(t)).map((type) => {
    const f = buildFitting(type, mats, maxAniso).group;
    f.rotation.z = REST[type];
    const turned = new THREE.Group();
    turned.add(f);
    const { wrap, size } = centred(turned);
    const slot = new THREE.Group();
    slot.add(wrap);
    scene.add(slot);
    return { slot, size, scale: 1 };
  });
  // Even out the sizes, then share the row's width.
  const ROW = 14.2;
  const GAP = 0.62;
  fits.forEach((f) => {
    f.scale = 1 / Math.max(f.size.x, f.size.y * 1.12);
  });
  const natural = fits.reduce((s, f) => s + f.size.x * f.scale, 0);
  const grow = (ROW - GAP * (fits.length - 1)) / natural;
  let x = -ROW / 2;
  fits.forEach((f) => {
    f.scale *= grow;
    const w = f.size.x * f.scale;
    f.x = x + w / 2;
    x += w + GAP;
  });

  const mark = buildMark(maxAniso, img);
  scene.add(mark);
  applyFinish(scene, finish);
  tube.skin.material.envMap = scene.environment;
  // The studio is turned so the mark's flat face shows deep copper, not the lights.
  mark.material.envMap = scene.environment;
  mark.material.envMapIntensity = finish.envIntensity;
  mark.material.envMapRotation.x = -0.6;
  const shadow = buildShadow();
  scene.add(shadow);

  const renderAt = (time) => {
    const t = ((time % DURATION) + DURATION) % DURATION;
    const blobs = []; // { half width, strength } for the shadow

    /* Tube and coil */
    const coming = t >= TUBE_IN[0];
    const tubeOn = t < COIL_OUT[1] || coming;
    tubeSlot.visible = tubeOn;
    if (tubeOn) {
      const tt = coming ? t - DURATION : t; // runs through zero at the loop
      const k = inOut(seg(tt, ...WIND));
      const g = coming ? lerp(0.12, 1, inOut(seg(t, ...TUBE_IN))) : 1;
      const s = tube.set(k, g);
      // Fit: width limit for the tube, height limit for the coil.
      const fit = 1 / Math.hypot(s.hx / 7, s.hy / 4.1);
      const inS = coming ? inOut(seg(t, TUBE_IN[0], TUBE_IN[0] + 0.4)) : 1;
      const outK = seg(t, ...COIL_OUT);
      const outS = coming ? 1 : 1 - inCubic(outK);
      tubeSlot.scale.setScalar(Math.max(1e-4, fit * inS * outS));
      tubeSlot.position.y = lerp(CENTRE_Y, 0.75, k);
      const sway = lerp(-0.42, 0.3, inOut(seg(tt, -0.8, WIND[0] + 1.2)));
      tubeSlot.rotation.set(lerp(0.1, 0, k), lerp(sway, 0, k), lerp(0.2, 0, k), "YXZ"); // the coil faces us square
      // The coil keeps turning in its own plane, then whips away.
      tube.group.rotation.z = -(inOut(seg(t, WIND[0], COIL_OUT[1] + 0.9)) * 2.6 + inCubic(outK) * 2.2) * (coming ? 0 : 1);
      blobs.push([lerp(6.3 * g, 3.3, k) * outS * inS, inS * outS]);
    }

    /* Fittings */
    const fitOn = t > FIT_IN[0] && t < FIT_OUT[1];
    fits.forEach((f, i) => {
      f.slot.visible = fitOn;
      if (!fitOn) return;
      const order = Math.abs(i - 2.5) - 0.5; // middle pair first
      const a = seg(t, FIT_IN[0] + order * 0.12, FIT_IN[0] + order * 0.12 + 0.9);
      const b = inOut(seg(t, FIT_OUT[0] + (2 - order) * 0.05, FIT_OUT[1] - order * 0.05));
      const move = (1 - (1 - a) ** 3) * (1 - b); // spreads out before it is full size
      f.slot.position.set(f.x * move, CENTRE_Y - 0.1, 0);
      f.slot.scale.setScalar(Math.max(1e-4, f.scale * inOut(a) * (1 - b)));
      const drift = seg(t, ...[FIT_IN[0], FIT_OUT[1]]);
      f.slot.rotation.set(0.16, (1 - inOut(a)) * -2.4 + lerp(-0.5, 0.45, drift) + b * 1.8, 0);
    });
    if (fitOn) {
      const on = inOut(seg(t, FIT_IN[0], FIT_IN[1])) * (1 - inOut(seg(t, ...FIT_OUT)));
      blobs.push([7.4 * on, on * 0.8]);
    }

    /* PT mark */
    const mi = seg(t, ...LOGO_IN);
    const mo = inCubic(seg(t, ...LOGO_OUT));
    mark.visible = mi > 0 && mo < 1;
    if (mark.visible) {
      mark.scale.setScalar(Math.max(1e-4, 5.7 * outBack(mi) * (1 - mo)));
      mark.position.y = CENTRE_Y;
      mark.rotation.set(0, lerp(-2.6, 0, 1 - (1 - mi) ** 3) + mo * 1.2, 0);
      const on = inOut(mi) * (1 - mo);
      blobs.push([2.6 * on, on]);
    }

    const total = blobs.reduce((s, b) => s + b[1], 0);
    shadow.visible = total > 0.01;
    if (shadow.visible) {
      const half = blobs.reduce((s, b) => s + b[0] * b[1], 0) / total;
      shadow.scale.set(half * 2.5, 0.8, 1);
      shadow.material.opacity = Math.min(1, total);
    }
    renderer.render(scene, camera);
  };

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingQuality = "high";
  const render = (t) => {
    renderAt(t);
    ctx.drawImage(renderer.domElement, 0, 0, outW, outH);
  };
  return { canvas, render };
}
