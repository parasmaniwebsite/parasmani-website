/**
 * The home page film: the site's own 3D models.
 *
 *   straight tube swings round -> winds up into a coil -> fittings come out
 *   through the coil -> they fly back in and the full logo comes out, and stays
 *
 * It plays once above the page's heading (src/components/HeroFilm.jsx) and
 * stops on its last frame, the logo. Two rules keep it looking right at every
 * screen size: nothing ever touches the edge of the frame, so nothing is cut
 * off, and the background is pure white, so the frame itself is invisible.
 *
 * render(t, dt) is a pure function of time. Every frame averages several
 * draws a moment apart, for smooth edges and a trace of motion blur.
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
} from "../../src/components/product3d/copperScene.js";
import { REST, buildFitting, centred, fittingMats } from "../../src/components/product3d/fittingsScene.js";
import logoUrl from "./logo.png";

export const DURATION = 8;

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

/* ---------- Timeline, seconds ---------- */
const WIND = [1.9, 3.5];
const LEAVE = [4.55, 5.45]; // the coil backs away
const FIT = [4.6, 5.6]; // the fittings come out of its middle
const BACK = [6.35, 6.95]; // and go back in
const LOGO = [6.5, 7.45];
const FLAT = [7.35, 7.8]; // copper turns into the printed logo

/* ---------- Tube that winds into a coil ----------
   Always an Archimedean spiral of some number of turns and length: with
   almost no turns that is a straight tube. Turns are never closer than the
   pitch, so the tube cannot cut through itself on the way. */
const START = { len: 24, R: 1 };
const END = { turns: 7, R: 0.26, r0: 2.4 };
const PITCH = 2.05; // in tube radii
END.len = TAU * END.turns * (END.r0 + (END.turns * END.R * PITCH) / 2);
const SEGS = 1300;
/* Where the print line sits along the tube. The first two are on the straight
   tube; the coil is far longer, and the rest fade in on it as it winds. */
const PRINTS = [0.27, 0.73, 0.045, 0.155, 0.385, 0.5, 0.615, 0.845, 0.95];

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

const buildWindingTube = (maxAniso) => {
  const group = new THREE.Group();
  const add = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const skin = add(grid(SEGS, 64), copperMaterial(true, maxAniso, COPPER_TUBE));
  const caps = [buildCap(1), buildCap(1)];
  group.add(...caps);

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
    m.material.transparent = true;
    return m;
  });

  const shape = (k) => {
    const turns = Math.max(0.001, END.turns * k ** 1.1);
    const len = Math.exp(lerp(Math.log(START.len), Math.log(END.len), k * k));
    const R = Math.exp(lerp(Math.log(START.R), Math.log(END.R), Math.min(1, k * 1.4)));
    const p = R * PITCH;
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
    return { at, R, len };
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
        pos[k] = q.x + nor[k] * r;
        pos[k + 1] = q.y + nor[k + 1] * r;
        pos[k + 2] = nor[k + 2] * r;
        k += 3;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  };

  const end = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const set = (k, roll) => {
    const s = shape(k);
    fill(skin.geometry, s, 0, 1, s.R, -0.5, 0.5, roll);
    caps.forEach((cap, i) => {
      const q = s.at(i);
      placeCap(cap, end.set(q.x, q.y, 0), dir.set(q.tx, q.ty, 0).multiplyScalar(i ? 1 : -1));
      cap.scale.setScalar(s.R);
    });
    // Print canvas height as a share of the way round: bigger on the coil,
    // where the tube is thin.
    const letters = lerp(0.125, 0.29, k);
    const share = (letters * TAU * s.R * canvas.width) / canvas.height / s.len;
    const mid = lerp(0.055, 0, k);
    prints.forEach((m, i) => {
      const u = PRINTS[i];
      m.material.opacity = i < 2 ? 1 : seg(k, 0.75, 1);
      m.visible = m.material.opacity > 0;
      if (m.visible) fill(m.geometry, s, u - share / 2, u + share / 2, s.R * 1.004, mid - letters / 2, mid + letters / 2, roll);
    });
    const line = [];
    for (let i = 0; i <= 160; i += 1) {
      const q = s.at(i / 160);
      line.push(new THREE.Vector3(q.x, q.y, 0));
    }
    return { line, R: s.R * 1.35 }; // with room for the caps
  };
  return { group, set };
};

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

const buildLogo = (img, maxAniso) => {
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
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 24,
    bevelEnabled: true,
    bevelThickness: 1.6,
    bevelSize: 1.1,
    bevelOffset: -1,
    bevelSegments: 4,
  });
  // One unit wide, its face at z = 0 and its middle at the origin.
  geo.translate(0, 0, -25.6);
  geo.scale(1 / width, 1 / width, 1 / width);
  const mat = copperMaterial(true, maxAniso, COPPER_TUBE);
  mat.map = null;
  mat.roughnessMap = null;
  mat.color.set(FINISHES.hard.color);
  mat.roughness = 0.2;
  const solid = new THREE.Mesh(geo, mat);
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
  return { group, solid, flat, ratio: height / width };
};

/* Where each fitting hangs: three across, two down, each turned a little so
   its name still reads. */
const FITTINGS = [
  { type: "elbow90", turn: [0.18, -0.3, 0.04] },
  { type: "ubend", turn: [0.12, 0.28, 0] },
  { type: "tee", turn: [0.2, -0.28, 0] },
  { type: "reducer", turn: [0.22, 0.3, 0.1] },
  { type: "coupling", turn: [0.28, -0.25, -0.12] },
  { type: "elbow45", turn: [0.16, 0.3, 0] },
];

export async function createHomeVideo(width, height, { samples = 24 } = {}) {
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
  scene.environment = finishEnvironment(renderer, finish);
  scene.environmentIntensity = finish.envIntensity;
  const camera = new THREE.PerspectiveCamera(30, width / height, 0.15, 120);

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
     which a tube along `line` exactly fills the frame, `margin` aside: each
     side of the view must clear every point. */
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const Z = new THREE.Vector3();
  const film = (g, line, R, [yaw, pitch, roll], margin, away = 1) => {
    eye.rotation.set(pitch, yaw, roll, "YXZ");
    eye.updateMatrix();
    eye.matrix.extractBasis(X, Y, Z);
    const ty = half * margin;
    const tx = ty * (width / height);
    const rx = R * Math.hypot(1, tx);
    const ry = R * Math.hypot(1, ty);
    const m = [-Infinity, -Infinity, -Infinity, -Infinity];
    line.forEach((p) => {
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

  /* Act 1: tube and coil */
  const tubeStage = stage();
  const tube = buildWindingTube(maxAniso);
  tubeStage.add(tube.group);
  const lean = tall ? 0.5 : 0; // the frame is squarer: lay the tube across it
  const look = track([
    [0, -1.1, -0.1, 0.1 + lean],
    [1, -0.86, -0.13, 0.08 + lean],
    [2, -0.55, -0.1, 0.02 + lean * 0.8],
    [2.7, 0, 0, 0],
    [3.5, 0.22, -0.42, 0],
    [4.3, -0.2, -0.24, 0],
    [4.9, 0, 0, 0],
    [5.5, 0, 0, 0],
  ]);

  /* Act 2: fittings, each scaled to its own cell of the frame */
  const fitStage = stage();
  const mats = fittingMats(maxAniso);
  const DIST = 11;
  const H = 2 * DIST * half;
  const W = H * (width / height);
  const fits = FITTINGS.map((f, i) => {
    const body = buildFitting(f.type, mats, maxAniso).group;
    body.rotation.z = REST[f.type];
    const turned = new THREE.Group();
    turned.add(body);
    const { wrap, size } = centred(turned);
    const slot = new THREE.Group();
    slot.add(wrap);
    fitStage.add(slot);
    const x = (i % 3) - 1;
    const y = i < 3 ? 1 : -1;
    const cellW = (Math.min(W, H * 2.1) * 0.94) / 3;
    const cellH = (H * 0.92) / 2;
    return {
      ...f,
      slot,
      size: Math.min((cellW * 0.86) / size.x, (cellH * 0.86) / size.y),
      x: x * cellW,
      y: (y * cellH) / 2,
    };
  });

  /* Act 3: the logo */
  const logoStage = stage();
  const logo = buildLogo(img, maxAniso);
  logoStage.add(logo.group);
  const logoW = Math.min(W * 0.9, (H * 0.86) / logo.ratio);
  applyFinish(scene, finish);

  const pose = (time) => {
    const t = clamp(time, 0, DURATION);

    tubeStage.visible = t < LEAVE[1];
    if (tubeStage.visible) {
      const k = inOut(seg(t, ...WIND));
      const { line, R } = tube.set(k, lerp(0.35, 0, k));
      const spin = -inOut(seg(t, WIND[0] + 0.3, LEAVE[1] + 0.4)) * 5.2;
      tube.group.rotation.z = spin;
      const turned = line.map((p) => p.applyAxisAngle(Z.set(0, 0, 1), spin));
      const gone = in3(seg(t, ...LEAVE));
      film(tubeStage, turned, R, look(t), 0.93, 1 + gone * 60);
    }

    fitStage.visible = t > FIT[0] && t < BACK[1] + 0.2;
    if (fitStage.visible) {
      eye.position.set(0, 0, DIST);
      eye.rotation.set(0, 0, 0);
      hang(fitStage);
      fits.forEach((f, i) => {
        const late = i * 0.03;
        const come = 1 - out3(seg(t, FIT[0] + late, FIT[1] + late));
        const go = in3(seg(t, BACK[0] + late, BACK[1] + late));
        const far = come + go;
        const s = t - 6;
        f.slot.position.set(f.x, f.y, 0).multiplyScalar(1 - far * 0.6);
        f.slot.position.z = -far * 150;
        f.slot.scale.setScalar(f.size);
        f.slot.rotation.set(f.turn[0] + come * 1.2, f.turn[1] * (1 - s * 0.5) + come * 2 - go * 2, f.turn[2]);
        f.slot.visible = far < 0.995;
      });
    }

    logoStage.visible = t > LOGO[0];
    if (logoStage.visible) {
      const come = 1 - out3(seg(t, ...LOGO));
      eye.position.set(0, 0, DIST);
      eye.rotation.set(0, 0, 0);
      hang(logoStage);
      logo.group.scale.setScalar(logoW);
      logo.group.position.z = -come * 170;
      logo.group.rotation.y = -come * 2.2;
      const flat = inOut(seg(t, ...FLAT));
      // Tipped a little in flight, where its face reflects deep copper.
      logo.group.rotation.x = 0.3 * (1 - inOut(seg(t, 7.1, FLAT[1])));
      logo.flat.visible = flat > 0;
      logo.flat.material.opacity = flat;
      logo.solid.visible = flat < 1;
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
    vec3 c = s.rgb;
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
      e[9] += ((halton(i + 1, 3) - 0.5) * 2) / height;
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
