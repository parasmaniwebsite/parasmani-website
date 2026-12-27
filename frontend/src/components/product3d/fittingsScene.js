/**
 * One persistent 3D scene for the copper fittings' "Scale Preview" panel.
 * Each spec tab has its own small display, all set out in one scene like
 * stands in a showroom; changing tab glides the camera from one stand to the
 * next, so nothing blinks or fades.
 *
 *  - od:     a 90° elbow, slowly turning, that grows with the chosen size.
 *  - wall:   a coupling seen close at one open end, at the straight tube's
 *            wall angle; the slider changes the bore only (the outside and
 *            its print never move).
 *  - length: the six types on a turntable; the chosen one turns to the front
 *            and sways a little, the rest sit back small.
 *  - temper: an equal tee with three long tubes (running off the frame)
 *            standing off its sockets. "Insert"
 *            slides the tubes home to the stop, then the brazing alloy flows
 *            round each joint; "Take apart" runs it back.
 *
 * Fittings are built in code: a planar centre-line (straight runs and arcs)
 * swept with an outside and an inside radius that change along it, so the
 * sockets stand proud of the body as on the real parts. Each socket carries
 * a dot-matrix PARASMANI print round it, as on the product photos.
 *
 * Imported only through a dynamic import() in SpecPreview3D.jsx.
 */
import * as THREE from "three";
import {
  BORE,
  COPPER_TUBE,
  FINISHES,
  applyFinish,
  buildTube,
  copperMaterial,
  drawDotText,
  finishEnvironment,
  orbitCamera,
  printMaterial,
  textCols,
} from "./copperScene.js";

const DURATION = 1.1; // seconds per tab change
const SPIN = 0.22; // rad/s, the size elbow's idle turn
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- Fitting proportions, in tube radii (tube OD / 2 = 1) ---------- */
const W = 0.11; // wall
const RS = 1 + W; // socket outside: slips over the tube
const RB = 1.0; // body outside: the same as the tube
const RI = RB - W; // body bore
const D = 1.5; // socket depth, mouth to tube stop
const SH = 0.22; // shoulder from socket down to body
const PRINT = "PARASMANI";

/* ---------- Centre-line in the XY plane: straight runs and arcs ---------- */
class PlanarPath {
  constructor(x = 0, y = 0, heading = 0) {
    this.segs = [];
    this.end = { x, y, h: heading };
    this.length = 0;
  }

  line(len) {
    const { x, y, h } = this.end;
    this.segs.push({ arc: false, s0: this.length, len, x, y, h });
    this.end = { x: x + Math.cos(h) * len, y: y + Math.sin(h) * len, h };
    this.length += len;
    return this;
  }

  // angle > 0 turns left (anticlockwise), R is the centre-line radius.
  arc(angle, R) {
    const sg = Math.sign(angle);
    const { x, y, h } = this.end;
    const cx = x - sg * R * Math.sin(h);
    const cy = y + sg * R * Math.cos(h);
    const len = Math.abs(angle) * R;
    this.segs.push({ arc: true, s0: this.length, len, cx, cy, h, R, sg });
    const hh = h + angle;
    this.end = { x: cx + sg * R * Math.sin(hh), y: cy - sg * R * Math.cos(hh), h: hh };
    this.length += len;
    return this;
  }

  // Point and heading `s` along the line.
  at(s) {
    const c = Math.min(this.length, Math.max(0, s));
    let seg = this.segs[0];
    for (const g of this.segs) if (g.s0 <= c) seg = g;
    const d = c - seg.s0;
    if (!seg.arc) return { x: seg.x + Math.cos(seg.h) * d, y: seg.y + Math.sin(seg.h) * d, h: seg.h };
    const hh = seg.h + (seg.sg * d) / seg.R;
    return { x: seg.cx + seg.sg * seg.R * Math.sin(hh), y: seg.cy - seg.sg * seg.R * Math.cos(hh), h: hh };
  }
}

/* Radius along the line from knots [s, r], eased between neighbours. */
const profile = (knots) => (s) => {
  if (s <= knots[0][0]) return knots[0][1];
  for (let i = 0; i < knots.length - 1; i += 1) {
    const [a, ra] = knots[i];
    const [b, rb] = knots[i + 1];
    if (s <= b) return b > a ? THREE.MathUtils.lerp(ra, rb, smooth((s - a) / (b - a))) : rb;
  }
  return knots[knots.length - 1][1];
};

/* Skin of radius rOf(s) round the line from s0 to s1. The line lies in the
   XY plane, so the frame round it is fixed: v = 0.25 always faces +Z. UVs
   run U along and V round, as TubeGeometry's do, and the winding matches it. */
const sweep = (path, s0, s1, rOf, radial, density = 30, floor = null) => {
  const tubular = Math.max(2, Math.ceil((s1 - s0) * density));
  const pos = new Float32Array((tubular + 1) * (radial + 1) * 3);
  const nor = new Float32Array(pos.length);
  const uv = new Float32Array((tubular + 1) * (radial + 1) * 2);
  const e = 1e-3;
  let k = 0;
  for (let i = 0; i <= tubular; i += 1) {
    const s = s0 + ((s1 - s0) * i) / tubular;
    const { x, y, h } = path.at(s);
    const tx = Math.cos(h);
    const ty = Math.sin(h);
    const r = rOf(s);
    const dr = (rOf(s + e) - rOf(s - e)) / (2 * e);
    for (let j = 0; j <= radial; j += 1) {
      const v = (j / radial) * Math.PI * 2;
      const c = -Math.cos(v);
      const sn = Math.sin(v);
      // Outward: N * c + B * sin, with N = (-ty, tx, 0) and B = +Z.
      const dx = -ty * c;
      const dy = tx * c;
      const dz = sn;
      pos[k * 3] = x + dx * r;
      pos[k * 3 + 1] = y + dy * r;
      pos[k * 3 + 2] = dz * r;
      // floor(z): lowest y allowed at this z (a branch seated on its run).
      if (floor) pos[k * 3 + 1] = Math.max(pos[k * 3 + 1], floor(pos[k * 3 + 2]));
      // A tapering skin leans its normal back along the line.
      const nx = dx - tx * dr;
      const ny = dy - ty * dr;
      const nl = Math.hypot(nx, ny, dz) || 1;
      nor[k * 3] = nx / nl;
      nor[k * 3 + 1] = ny / nl;
      nor[k * 3 + 2] = dz / nl;
      uv[k * 2] = i / tubular;
      uv[k * 2 + 1] = j / radial;
      k += 1;
    }
  }
  const index = [];
  for (let i = 1; i <= tubular; i += 1) {
    for (let j = 1; j <= radial; j += 1) {
      const a = (radial + 1) * (i - 1) + (j - 1);
      const b = (radial + 1) * i + (j - 1);
      const c = (radial + 1) * i + j;
      const d = (radial + 1) * (i - 1) + j;
      index.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
};

/* Dot-matrix PARASMANI round a socket, centred `turn` of the way round
   (0.25 faces +Z) at `s` along the line. */
const printBand = (path, s, r, turn, maxAniso) => {
  const circPx = 1024;
  const pitch = (circPx * 0.27) / textCols(PRINT);
  const bandPx = Math.ceil(pitch * 9);
  const canvas = document.createElement("canvas");
  canvas.width = bandPx;
  canvas.height = circPx;
  const ctx = canvas.getContext("2d");
  const len = textCols(PRINT) * pitch;
  [-circPx, 0, circPx].forEach((wrap) => {
    ctx.save();
    // Runs round the tube (canvas y), letter tops toward the line's end.
    ctx.translate((bandPx + 7 * pitch) / 2, (1 - turn) * circPx - len / 2 + wrap);
    ctx.rotate(Math.PI / 2);
    drawDotText(ctx, PRINT, pitch);
    ctx.restore();
  });
  const bandLen = (bandPx / circPx) * 2 * Math.PI * r;
  const geo = sweep(path, s - bandLen / 2, s + bandLen / 2, () => r * 1.006, 128, 4 / bandLen);
  return new THREE.Mesh(geo, printMaterial(canvas, maxAniso));
};

/* One swept piece of a fitting: outside, bore, and a flat ring at each open
   end. Returns the mouths (open socket ends) in the piece's frame. */
const piece = (
  mats,
  path,
  outer,
  inner,
  { openStart = true, openEnd = true, radial = 96, floorOuter = null, floorInner = null } = {},
) => {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(sweep(path, 0, path.length, outer, radial, 30, floorOuter), mats.copper));
  group.add(new THREE.Mesh(sweep(path, 0, path.length, inner, radial, 30, floorInner), mats.bore));
  const mouths = [];
  const mouth = (s, sign) => {
    const { x, y, h } = path.at(s);
    const d = V(Math.cos(h), Math.sin(h), 0).multiplyScalar(sign);
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner(s), outer(s), radial, 1), mats.ring);
    ring.position.set(x, y, 0);
    ring.quaternion.setFromUnitVectors(V(0, 0, 1), d);
    group.add(ring);
    mouths.push({ p: V(x, y, 0), d, r: inner(s), R: outer(s) });
  };
  if (openStart) mouth(0, -1);
  if (openEnd) mouth(path.length, 1);
  return { group, mouths };
};

/* Socket - shoulder - body - shoulder - socket, for a line `L` long. */
const socketsOuter = (L, body = RB) =>
  profile([
    [0, RS - 0.025],
    [0.05, RS],
    [D, RS],
    [D + SH, body],
    [L - D - SH, body],
    [L - D, RS],
    [L - 0.05, RS],
    [L, RS - 0.025],
  ]);
const socketsInner = (L) =>
  profile([
    [0, 1],
    [D - 0.04, 1],
    [D + 0.1, RI],
    [L - D - 0.1, RI],
    [L - D + 0.04, 1],
    [L, 1],
  ]);

/* A fitting at tube radius 1, lying in the XY plane, prints facing +Z (and
   on the back). Returns { group, mouths }. */
const TYPES = ["elbow90", "elbow45", "coupling", "reducer", "tee", "ubend"];
const buildFitting = (type, mats, maxAniso) => {
  const group = new THREE.Group();
  const mouths = [];
  const add = (path, outer, inner, opts, prints) => {
    const p = piece(mats, path, outer, inner, opts);
    group.add(p.group);
    mouths.push(...p.mouths);
    prints.forEach(([s, r]) => {
      group.add(printBand(path, s, r, 0.25, maxAniso));
      group.add(printBand(path, s, r, 0.75, maxAniso));
    });
  };
  if (type === "elbow90" || type === "elbow45" || type === "ubend") {
    const path =
      type === "ubend"
        ? new PlanarPath().line(D + 0.5).arc(Math.PI, 1.9).line(D + 0.5)
        : new PlanarPath().line(D).arc(type === "elbow90" ? Math.PI / 2 : Math.PI / 4, 1.6).line(D);
    const L = path.length;
    add(path, socketsOuter(L), socketsInner(L), {}, [
      [D * 0.5, RS],
      [L - D * 0.5, RS],
    ]);
  } else if (type === "coupling") {
    // One socket each way, a rolled groove (the tube stop) in the middle.
    const L = 2 * D + 0.24;
    const m = L / 2;
    const path = new PlanarPath(-m, 0).line(L);
    const outer = profile([
      [0, RS - 0.025],
      [0.05, RS],
      [m - 0.14, RS],
      [m, RS - 0.05],
      [m + 0.14, RS],
      [L - 0.05, RS],
      [L, RS - 0.025],
    ]);
    const inner = profile([
      [0, 1],
      [m - 0.14, 1],
      [m, 1 - 0.08],
      [m + 0.14, 1],
      [L, 1],
    ]);
    add(path, outer, inner, {}, [
      [D * 0.5, RS],
      [L - D * 0.5, RS],
    ]);
  } else if (type === "reducer") {
    const r2 = 0.62;
    const rs2 = r2 + W * 0.85;
    const cone = 0.9;
    const D2 = 1.15;
    const L = D + cone + D2;
    const path = new PlanarPath(-L / 2, 0).line(L);
    const outer = profile([
      [0, RS - 0.025],
      [0.05, RS],
      [D, RS],
      [D + cone, rs2],
      [L - 0.05, rs2],
      [L, rs2 - 0.02],
    ]);
    const inner = profile([
      [0, 1],
      [D - 0.02, 1],
      [D + cone, r2],
      [L, r2],
    ]);
    add(path, outer, inner, {}, [
      [D * 0.5, RS],
      [L - D2 * 0.5, rs2],
    ]);
  } else if (type === "tee") {
    // Run along X; the branch rises from the middle of the body.
    const half = D + 1.2;
    const run = new PlanarPath(-half, 0).line(2 * half);
    add(run, socketsOuter(2 * half), socketsInner(2 * half), {}, [
      [D * 0.5, RS],
      [2 * half - D * 0.5, RS],
    ]);
    // The branch starts at the run's axis and is seated on the run: its skin
    // and bore stop on the run's outside and bore, the saddle of a real tee.
    const y0 = 0;
    const Lb = 1.2 - y0 + D;
    const branch = new PlanarPath(0, y0, Math.PI / 2).line(Lb);
    const outer = profile([
      [0, RB],
      [Lb - D - SH, RB],
      [Lb - D, RS],
      [Lb - 0.05, RS],
      [Lb, RS - 0.025],
    ]);
    const inner = profile([
      [0, RI],
      [Lb - D - 0.1, RI],
      [Lb - D + 0.04, 1],
      [Lb, 1],
    ]);
    const seat = (r) => (z) => Math.sqrt(Math.max(0, r * r - z * z)) * 0.998;
    add(branch, outer, inner, { openStart: false, floorOuter: seat(RB), floorInner: seat(RI) }, [[Lb - D * 0.5, RS]]);
  }
  return { group, mouths };
};

/* Wraps an object so its bounding box centre sits at the origin. */
const centred = (object) => {
  const box = new THREE.Box3().setFromObject(object);
  const c = box.getCenter(new THREE.Vector3());
  object.position.sub(c);
  const wrap = new THREE.Group();
  wrap.add(object);
  return { wrap, size: box.getSize(new THREE.Vector3()) };
};

/* ---------- Size scale ----------
   Fitting size 6-130 mm on a square-root curve, so small sizes still read
   while the largest is clearly the giant (as on the straight tube). */
const SIZE = { min: 6, max: 130 };
const sizeScale = (mm) => {
  const k = clamp01((mm - SIZE.min) / (SIZE.max - SIZE.min));
  return 0.1 + Math.sqrt(k) * 0.4;
};

const WALL_REF_OD = 22.23; // the wall view is drawn to scale on this O.D.

/* Materials shared by every fitting. The bore is copper in shadow: in a
   short socket it is seen at a steep angle, where a metal mirrors the bright
   room almost white, so its reflections are turned well down to keep it the
   deep copper of the straight tube's bore. */
const fittingMats = (maxAniso) => {
  const mats = {
    copper: copperMaterial(true, maxAniso, COPPER_TUBE),
    ring: copperMaterial(false, maxAniso, COPPER_TUBE),
    bore: new THREE.MeshStandardMaterial({
      color: BORE,
      metalness: 1,
      roughness: 0.55,
      envMapIntensity: 0.32,
      side: THREE.BackSide,
    }),
  };
  mats.ring.side = THREE.DoubleSide;
  return mats;
};

/* ---------- Hero "View in 3D" viewer ----------
   All six types in one straight line, seen from the front. The chosen one
   sits in the middle, full size, and turns slowly; drag turns it any way,
   all the way round. The rest stand small at either side, upright; a tap or
   click on one brings it to the middle and calls onPick(type). */
export const FITTING_TYPES = TYPES;
const REST = {
  // Upright, prints to the front, as on the hero photo.
  coupling: Math.PI / 2,
  elbow90: 0,
  elbow45: 0,
  ubend: -Math.PI / 2,
  reducer: -Math.PI / 2,
  tee: 0,
};
const SMALL_SIZE = 0.5;
const POINTED_SIZE = 0.58; // a small one under the mouse
const TAP_SLOP = 8; // px a finger may slip and still be tapping
const LINE_GAP = 0.32;

export function mountFittingsViewer(container, { type = TYPES[0], autoRotate = true, onPick } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio)));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";
  container.appendChild(canvas);

  const finish = FINISHES.hard;
  const scene = new THREE.Scene();
  const envTexture = finishEnvironment(renderer, finish);
  scene.environment = envTexture;
  scene.environmentIntensity = finish.envIntensity;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);

  const mats = fittingMats(maxAniso);
  const items = TYPES.map((t) => {
    const f = buildFitting(t, mats, maxAniso).group;
    f.rotation.z = REST[t];
    const turned = new THREE.Group();
    turned.add(f);
    const { wrap, size } = centred(turned);
    wrap.scale.setScalar(1 / Math.max(size.x, size.y)); // 1 unit across, front on
    const spin = new THREE.Group(); // the visitor's turn of this piece
    spin.add(wrap);
    const slot = new THREE.Group(); // place and size in the line
    slot.add(spin);
    scene.add(slot);
    return { type: t, slot, spin, size: SMALL_SIZE, x: 0 };
  });
  applyFinish(scene, finish);

  let chosen = Math.max(0, TYPES.indexOf(type));
  let spinning = autoRotate;
  const vel = { x: 0, y: 0 };
  let zoom = 1;

  /* Line: the chosen piece at x = 0, the others either side, edge to edge
     with a small gap, as they grow and shrink. */
  const layout = () => {
    const c = items[chosen];
    c.x = 0;
    for (let i = chosen + 1; i < items.length; i += 1) {
      items[i].x = items[i - 1].x + (items[i - 1].size + items[i].size) / 2 + LINE_GAP;
    }
    for (let i = chosen - 1; i >= 0; i -= 1) {
      items[i].x = items[i + 1].x - (items[i + 1].size + items[i].size) / 2 - LINE_GAP;
    }
  };
  let lineX = 0; // the line slides so the chosen piece comes to the middle
  layout();
  items.forEach((it, i) => {
    it.size = i === chosen ? 1 : SMALL_SIZE;
  });
  layout();

  /* Camera: straight on, a touch above. Wide screens fit the whole line,
     narrow ones the chosen piece and its neighbours. Bottom px are kept for
     the picker. */
  const view = { w: 1, h: 1 };
  const DIR = new THREE.Vector3(0, 0.16, 1).normalize();
  const place = () => {
    const bottom = view.w < 640 ? 150 : 104;
    const bh = Math.max(1, view.h - bottom);
    camera.aspect = view.w / bh;
    camera.setViewOffset(view.w, bh, 0, 0, view.w, view.h);
    camera.updateProjectionMatrix();
    const all = 1 + 5 * SMALL_SIZE + 5 * LINE_GAP + 2 * SMALL_SIZE;
    const width = camera.aspect >= 1.1 ? all : 1 + 2 * (SMALL_SIZE + LINE_GAP) + 0.2;
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    const dist = Math.max((width / 2) / Math.tan(hHalf), 1.25 / Math.tan(vHalf)) * zoom;
    camera.position.copy(DIR).multiplyScalar(dist);
    camera.lookAt(0, 0, 0);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    view.w = w;
    view.h = h;
    place();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  /* Drag turns the chosen piece about the screen's axes, with a little
     momentum; it stops the slow turn for good. */
  const qStep = new THREE.Quaternion();
  const AX = new THREE.Vector3(1, 0, 0);
  const AY = new THREE.Vector3(0, 1, 0);
  const turn = (dx, dy) => {
    const q = items[chosen].spin.quaternion;
    q.premultiply(qStep.setFromAxisAngle(AY, dx));
    q.premultiply(qStep.setFromAxisAngle(AX, dy));
  };
  /* The small piece under the pointer, or -1. Each one's whole place in the
     line counts, not just its metal, so it is easy to hit with a finger. */
  const ray = new THREE.Raycaster();
  const FRONT = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const pieceAt = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = 1 - ((e.clientY - r.top) / r.height) * 2;
    ray.setFromCamera(new THREE.Vector2(x, y), camera);
    if (!ray.ray.intersectPlane(FRONT, hit)) return -1;
    const i = items.findIndex(
      (it) => Math.abs(hit.x - it.x - lineX) < (it.size + LINE_GAP) / 2 && Math.abs(hit.y) < it.size / 2 + 0.15,
    );
    return i === chosen ? -1 : i;
  };
  const select = (i) => {
    if (i < 0 || i === chosen) return;
    // Keep the line still on screen while its centre moves to the new one.
    lineX = items[i].x + lineX;
    chosen = i;
    pointed = -1;
    spinning = autoRotate;
    vel.x = 0;
    vel.y = 0;
  };

  let pointed = -1; // the small piece under the mouse
  let dragging = null;
  const onDown = (e) => {
    dragging = { x: e.clientX, y: e.clientY, id: e.pointerId, x0: e.clientX, y0: e.clientY, tap: pieceAt(e) };
    pointed = -1;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
    spinning = false;
    vel.x = 0;
    vel.y = 0;
  };
  const onMove = (e) => {
    if (!dragging) {
      pointed = e.pointerType === "mouse" ? pieceAt(e) : -1;
      canvas.style.cursor = pointed < 0 ? "grab" : "pointer";
      return;
    }
    if (e.pointerId !== dragging.id) return;
    if (dragging.tap >= 0) {
      if (Math.hypot(e.clientX - dragging.x0, e.clientY - dragging.y0) < TAP_SLOP) return;
      dragging.tap = -1; // moved too far: a drag after all
    }
    vel.x = (e.clientX - dragging.x) * 0.009;
    vel.y = (e.clientY - dragging.y) * 0.009;
    turn(vel.x, vel.y);
    dragging.x = e.clientX;
    dragging.y = e.clientY;
  };
  const onUp = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const { tap } = dragging;
    dragging = null;
    canvas.style.cursor = "grab";
    if (e.type === "pointerup" && tap >= 0) {
      select(tap);
      onPick?.(TYPES[tap]);
    }
  };
  const onLeave = () => {
    pointed = -1;
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  const IDENTITY = new THREE.Quaternion();
  const clock = new THREE.Clock();
  let active = true;
  let frame = 0;
  const loop = () => {
    if (!active) return;
    const dt = Math.min(0.25, clock.getDelta());
    const k = Math.min(1, dt * 6);
    items.forEach((it, i) => {
      const want = i === chosen ? 1 : i === pointed ? POINTED_SIZE : SMALL_SIZE;
      it.size += (want - it.size) * k;
      // Pieces not chosen settle back upright.
      if (i !== chosen) it.spin.quaternion.slerp(IDENTITY, k);
    });
    layout();
    lineX += (0 - lineX) * k;
    items.forEach((it) => {
      it.slot.position.set(it.x + lineX, 0, 0);
      it.slot.scale.setScalar(it.size);
    });
    if (spinning) items[chosen].spin.quaternion.premultiply(qStep.setFromAxisAngle(AY, dt * 0.45));
    else if (!dragging && (Math.abs(vel.x) > 1e-4 || Math.abs(vel.y) > 1e-4)) {
      turn(vel.x, vel.y);
      vel.x *= 0.92;
      vel.y *= 0.92;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  };
  loop();

  return {
    select(next) {
      select(TYPES.indexOf(next));
    },
    setCaps() {},
    zoomIn() {
      zoom = Math.max(0.45, zoom * 0.8);
      place();
    },
    zoomOut() {
      zoom = Math.min(2.2, zoom / 0.8);
      place();
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) {
        clock.getDelta();
        loop();
      } else cancelAnimationFrame(frame);
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => {
        if (!o.geometry) return;
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.roughnessMap?.dispose();
        o.material.dispose();
      });
      envTexture.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

export function mountFittingsScene(container, { tab = "od", values = {}, animate = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio)));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  container.appendChild(canvas);

  // Bright drawn copper, as on the fittings photos.
  const finish = FINISHES.hard;
  const scene = new THREE.Scene();
  const envTexture = finishEnvironment(renderer, finish);
  scene.environment = envTexture;
  scene.environmentIntensity = finish.envIntensity;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 200);

  const mats = fittingMats(maxAniso);
  // Silver brazing alloy: a soft, warm silver, a little less bright than
  // the copper so it reads as metal rather than a cream band.
  const alloyMat = new THREE.MeshStandardMaterial({
    color: "#BBAE98",
    metalness: 1,
    roughness: 0.42,
    envMapIntensity: 0.8,
    side: THREE.DoubleSide,
  });

  /* ---------- Stands ----------
     Each stand: { group, dir, focus, fit, update(values), tick(dt) -> busy }.
     focus is the camera target relative to the stand. */
  /* Close enough that the next stand comes into view as the last one leaves,
     far enough that none shows at rest (the tee's side tubes are long, so
     its stand sits a little further out). */
  const ORIGIN = { od: V(0, 0, 0), wall: V(5, 0, 0), length: V(0, -5.5, 0), temper: V(7.5, -5.5, 0) };
  const stands = {};

  const buildOd = () => {
    const { wrap } = centred(buildFitting("elbow90", mats, maxAniso).group);
    const spin = new THREE.Group();
    spin.add(wrap);
    let k = 0;
    let target = 0;
    return {
      object: spin,
      dir: V(0, 0.42, 1).normalize(),
      focus: V(0, 0, 0),
      fit: 1.5,
      update(v) {
        target = sizeScale(v.size ?? 12.7);
        if (!k || !animate) k = target;
        spin.scale.setScalar(k);
      },
      tick(dt) {
        let busy = false;
        if (animate) {
          spin.rotation.y += dt * SPIN;
          busy = true;
        }
        if (Math.abs(target - k) > 1e-4) {
          k += (target - k) * Math.min(1, dt * 7);
          spin.scale.setScalar(k);
          busy = true;
        }
        return busy;
      },
    };
  };

  const buildWall = () => {
    /* A coupling lying at the straight tube's wall angle, seen close at one
       open end so the wall reads as a ring. A socket has to take the same
       22.23 mm tube whatever its wall, so the bore never changes: a thicker
       wall grows the outside. */
    const g = 0.29 / (RS * 1.15);
    const L = 2 * D + 0.24;
    const m = L / 2;
    const path = new PlanarPath(-m, 0).line(L);
    const ri = RS; // the bore: the tube's outside, fixed
    const mmToUnit = ri / (WALL_REF_OD / 2);
    // Outside skin and print, built at radius RS and stretched round the
    // axis (the path runs along X) as the wall changes.
    const outer = profile([
      [0, RS - 0.025],
      [0.05, RS],
      [m - 0.14, RS],
      [m, RS - 0.05],
      [m + 0.14, RS],
      [L - 0.05, RS],
      [L, RS - 0.025],
    ]);
    const shell = new THREE.Group();
    shell.add(new THREE.Mesh(sweep(path, 0, L, outer, 192), mats.copper));
    [D * 0.5, L - D * 0.5].forEach((at) => {
      shell.add(printBand(path, at, RS, 0.25, maxAniso));
      shell.add(printBand(path, at, RS, 0.75, maxAniso));
    });
    // The tube stop: the bore pinched in by the rolled groove.
    const inner = profile([
      [0, ri],
      [m - 0.14, ri],
      [m, ri - 0.08],
      [m + 0.14, ri],
      [L, ri],
    ]);
    const bore = new THREE.Mesh(sweep(path, 0, L, inner, 128), mats.bore);
    const rings = [new THREE.Mesh(undefined, mats.ring), new THREE.Mesh(undefined, mats.ring)];
    rings[0].position.set(-m, 0, 0);
    rings[0].rotation.y = -Math.PI / 2;
    rings[1].position.set(m, 0, 0);
    rings[1].rotation.y = Math.PI / 2;
    const coupling = new THREE.Group();
    coupling.add(shell, bore, ...rings);
    coupling.scale.setScalar(g);
    // Same turn as the straight tube's wall view (its tube runs along -X here).
    const tilt = new THREE.Group();
    tilt.rotation.set(0.3, 0.75, -0.1);
    tilt.add(coupling);
    const axis = V(-1, 0, 0).applyEuler(tilt.rotation);
    const end = axis.clone().multiplyScalar(m * g);
    let wall = null;
    const set = (w) => {
      if (w === wall) return;
      wall = w;
      const ro = ri + w * mmToUnit;
      const f = ro / RS;
      shell.scale.set(1, f, f);
      rings.forEach((r) => {
        r.geometry?.dispose();
        r.geometry = new THREE.RingGeometry(ri, (RS - 0.025) * f, 128, 1);
      });
    };
    return {
      object: tilt,
      dir: V(0, 1.2, 5).normalize().addScaledVector(axis, 0.75).normalize(),
      focus: end.clone().multiplyScalar(0.8),
      fit: 0.66,
      update(v) {
        set(v.wall ?? 0.7);
      },
      tick: () => false,
    };
  };

  const buildTypes = () => {
    /* The six types round a turntable, each scaled to the same size and
       facing out. The chosen one comes to the front and sways gently. */
    const Rc = 2.4;
    const SMALL = 0.55;
    const ring = new THREE.Group();
    const items = TYPES.map((type, i) => {
      const { wrap, size } = centred(buildFitting(type, mats, maxAniso).group);
      wrap.scale.setScalar(1.2 / Math.max(size.x, size.y, size.z));
      const sway = new THREE.Group();
      sway.add(wrap);
      const a = (i / TYPES.length) * Math.PI * 2;
      const slot = new THREE.Group();
      slot.position.set(Math.sin(a) * Rc, 0, Math.cos(a) * Rc);
      slot.rotation.y = a;
      slot.add(sway);
      ring.add(slot);
      return { type, a, sway, size: 1 };
    });
    let chosen = null;
    let turn = null; // { from, to, t }
    let time = 0;
    return {
      object: ring,
      dir: V(0, 0.3, 1).normalize(),
      focus: V(0, 0, Rc),
      fit: 1.0,
      update(v) {
        const next = TYPES.includes(v.type) ? v.type : TYPES[0];
        if (next === chosen) return;
        chosen = next;
        const a = -items.find((it) => it.type === next).a;
        const from = ring.rotation.y;
        const to = from + Math.atan2(Math.sin(a - from), Math.cos(a - from));
        if (!animate) ring.rotation.y = to;
        else turn = { from, to, t: 0 };
      },
      tick(dt) {
        let busy = false;
        if (turn) {
          turn.t = Math.min(1, turn.t + dt / 0.9);
          ring.rotation.y = THREE.MathUtils.lerp(turn.from, turn.to, ease(turn.t));
          if (turn.t >= 1) turn = null;
          busy = true;
        }
        if (animate) {
          time += dt;
          items.forEach((it) => {
            const want = it.type === chosen ? 0.42 * Math.sin(time * 0.6) : 0;
            it.sway.rotation.y += (want - it.sway.rotation.y) * Math.min(1, dt * 3);
          });
          busy = true;
        }
        // The rest sit back small, so the chosen one reads on its own.
        items.forEach((it) => {
          const want = it.type === chosen ? 1 : SMALL;
          if (Math.abs(want - it.size) < 1e-4) return;
          it.size += (want - it.size) * (animate ? Math.min(1, dt * 5) : 1);
          it.sway.scale.setScalar(it.size);
          busy = true;
        });
        return busy;
      },
    };
  };

  const buildTemper = () => {
    /* An equal tee with a tube standing off each socket. Insert slides the
       tubes home to the stop, one after another, then the alloy flows round
       each joint. */
    const T = 0.3; // tube radius in the scene
    const tee = buildFitting("tee", mats, maxAniso);
    tee.group.scale.setScalar(T);
    const group = new THREE.Group();
    group.add(tee.group);
    const GAP = 0.8; // how far the tubes stand off before insertion
    const joints = tee.mouths.map((m, i) => {
      // Long tubes: they run off the frame, so no far ends or caps show.
      const len = 3;
      // Tubes are printed running toward their -Y end; the right-hand tube
      // goes in end over end so its print reads left to right too.
      const flip = m.d.x > 0.5;
      const holder = new THREE.Group();
      holder.position.copy(m.p).multiplyScalar(T);
      holder.quaternion.setFromUnitVectors(V(0, 1, 0), m.d);
      const built = buildTube(maxAniso, {
        R: T * 0.996,
        r: T * RI,
        L: len,
        printRound: [0.62, 0.62, 0.75][i] ?? 0.5,
      });
      built.object.rotation.set(flip ? Math.PI : 0, 0, 0);
      built.tube.rotation.set(0, 0, 0);
      built.caps.visible = false;
      const slide = new THREE.Group();
      slide.add(built.object);
      holder.add(slide);
      const fillet = new THREE.Mesh(undefined, alloyMat);
      holder.add(fillet);
      group.add(holder);
      return { slide, fillet, len, rt: T, rs: m.R * T, flow: -1 };
    });
    // Fillet: a concave ring from the socket mouth onto the tube, built
    // round `k` of the way (the alloy running round the joint).
    const setFillet = (j, k) => {
      if (Math.abs(k - j.flow) < 1e-4) return;
      j.flow = k;
      j.fillet.visible = k > 0.001;
      if (!j.fillet.visible) return;
      const f = j.rs - j.rt + T * 0.03;
      const h = T * 0.2;
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 9) * (Math.PI / 2);
        return new THREE.Vector2(j.rt + f * (1 - Math.sin(a)), h * (1 - Math.cos(a)));
      });
      j.fillet.geometry?.dispose();
      j.fillet.geometry = new THREE.LatheGeometry(pts, 72, 0, Math.PI * 2 * k);
    };
    const Dw = D * T; // socket depth in the scene
    const place = (p) => {
      const time = p * 2;
      joints.forEach((j, i) => {
        const k = smooth(clamp01((time - 0.15 * i) / 0.9));
        j.slide.position.y = j.len / 2 - Dw + 0.004 + GAP * (1 - k);
        setFillet(j, smooth(clamp01((time - 1.3) / 0.7)));
      });
    };
    let p = 0;
    let want = 0;
    place(0);
    group.rotation.z = 0.12;
    return {
      object: group,
      dir: V(0.32, 0.42, 1).normalize(),
      focus: V(0, 0.5, 0),
      // Phones: the side tubes may run off; the tee stays large.
      fit: (narrow) => (narrow ? 1.5 : 1.75),
      update(v) {
        want = v.inserted ? 1 : 0;
        if (!animate) {
          p = want;
          place(p);
        }
      },
      tick(dt) {
        if (p === want) return false;
        // Taking apart runs a little quicker than putting together.
        const speed = want > p ? 1 / 2 : 1 / 1.3;
        p = want > p ? Math.min(want, p + dt * speed) : Math.max(want, p - dt * speed);
        place(p);
        return true;
      },
    };
  };

  const BUILDERS = { od: buildOd, wall: buildWall, length: buildTypes, temper: buildTemper };
  const standFor = (t) => {
    if (stands[t]) return stands[t];
    const st = BUILDERS[t]();
    st.object.position.add(ORIGIN[t]);
    applyFinish(st.object, finish);
    st.object.visible = false;
    scene.add(st.object);
    st.update(state.values);
    stands[t] = st;
    return st;
  };

  /* ---------- Camera ---------- */
  const small = () => window.innerWidth < 640;
  const view = { w: 1, h: 1 };
  /* Panel band each tab frames into: px kept clear for the header (top) and
     the controls (bottom). */
  const bandFor = (t) => {
    const top = small() ? 48 : 64;
    if (t === "length") return { top, bottom: small() ? 104 : 108 };
    if (t === "temper") return { top, bottom: small() ? 100 : 110 };
    return { top, bottom: small() ? 92 : 110 };
  };
  const poseFor = (t) => {
    const st = standFor(t);
    const fit = typeof st.fit === "function" ? st.fit(small()) : st.fit;
    return { dir: st.dir, target: ORIGIN[t].clone().add(st.focus), fit };
  };
  const cameraFor = (p, band) => {
    const bh = Math.max(1, view.h - band.top - band.bottom);
    const aspect = view.w / bh;
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const dist = p.fit / Math.sin(Math.min(vHalf, hHalf));
    return { position: p.target.clone().addScaledVector(p.dir, dist), target: p.target.clone() };
  };
  const setCamera = (position, target, band) => {
    const bh = Math.max(1, view.h - band.top - band.bottom);
    camera.aspect = view.w / bh;
    // The band is the frame; the canvas runs past it above and below.
    camera.setViewOffset(view.w, bh, 0, -band.top, view.w, view.h);
    camera.updateProjectionMatrix();
    camera.position.copy(position);
    camera.lookAt(target);
  };

  /* ---------- State ---------- */
  const clock = new THREE.Clock();
  let state = { tab, values: { ...values } };
  let travel = null; // { from tab, camPos, target, band, t }
  let currentTarget = new THREE.Vector3();
  let currentBand = bandFor(state.tab);

  const show = () => {
    Object.entries(stands).forEach(([t, st]) => {
      // A strict boolean: three.js only skips objects whose visible is false.
      st.object.visible = t === state.tab || Boolean(travel && t === travel.tab);
    });
  };
  const settle = () => {
    currentBand = bandFor(state.tab);
    const cam = cameraFor(poseFor(state.tab), currentBand);
    currentTarget = cam.target;
    setCamera(cam.position, cam.target, currentBand);
  };

  const apply = (next) => {
    const prevTab = state.tab;
    state = { tab: next.tab, values: { ...next.values } };
    standFor(state.tab);
    Object.values(stands).forEach((st) => st.update(state.values));
    if (state.tab === prevTab) return;
    if (!animate) {
      travel = null;
      show();
      settle();
      return;
    }
    travel = {
      tab: travel && travel.t < 0.5 ? travel.tab : prevTab,
      camPos: camera.position.clone(),
      target: currentTarget.clone(),
      band: { ...currentBand },
      t: 0,
    };
    show();
  };

  const stepTravel = (dt) => {
    if (!travel) return false;
    travel.t = Math.min(1, travel.t + dt / DURATION);
    const k = ease(travel.t);
    const band = bandFor(state.tab);
    currentBand = {
      top: THREE.MathUtils.lerp(travel.band.top, band.top, k),
      bottom: THREE.MathUtils.lerp(travel.band.bottom, band.bottom, k),
    };
    const cam = cameraFor(poseFor(state.tab), currentBand);
    currentTarget = travel.target.clone().lerp(cam.target, k);
    setCamera(
      orbitCamera(travel.camPos, travel.target, cam.position, cam.target, currentTarget, k),
      currentTarget,
      currentBand,
    );
    if (travel.t >= 1) {
      travel = null;
      show();
      settle();
    }
    return true;
  };

  /* ---------- Size, loop ---------- */
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    view.w = w;
    view.h = h;
    if (!travel) settle();
  };
  standFor(state.tab);
  show();
  resize();

  // Build the other stands a little after the first frame, so a tab
  // change never waits on one.
  const prebuild = Object.keys(BUILDERS).filter((t) => t !== state.tab);
  let prebuildTimer = 0;
  const buildNext = () => {
    const t = prebuild.shift();
    if (!t) return;
    standFor(t);
    show();
    prebuildTimer = setTimeout(buildNext, 120);
  };
  prebuildTimer = setTimeout(buildNext, 400);

  let active = true;
  let frame = 0;
  let dirty = true;
  let pending = null;
  const ro = new ResizeObserver(() => {
    resize();
    dirty = true;
  });
  ro.observe(container);
  const loop = () => {
    if (!active) return;
    const dt = Math.min(0.25, clock.getDelta());
    if (pending) {
      apply(pending);
      pending = null;
      dirty = true;
    }
    if (stepTravel(dt)) dirty = true;
    // Visible stands animate; a joint part way through keeps moving off screen.
    Object.entries(stands).forEach(([t, st]) => {
      if ((st.object.visible || t === "temper") && st.tick(dt)) dirty = true;
    });
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    frame = requestAnimationFrame(loop);
  };
  loop();

  return {
    // next: { tab, values: { size, wall, type, inserted } }
    update(next) {
      pending = next;
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) {
        clock.getDelta();
        dirty = true;
        loop();
      } else {
        cancelAnimationFrame(frame);
      }
    },
    dispose() {
      active = false;
      clearTimeout(prebuildTimer);
      cancelAnimationFrame(frame);
      ro.disconnect();
      scene.traverse((o) => {
        if (!o.geometry) return;
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.roughnessMap?.dispose();
        o.material.dispose();
      });
      envTexture.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
