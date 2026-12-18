/**
 * One persistent 3D scene for the pancake coil's "Scale Preview" panel.
 * There is one coil throughout. Each spec tab is a coil shape (tube size,
 * turns, hole) plus a turn of the coil and a camera pose; changing tab morphs
 * the coil from one shape to the next, turns it, and glides the camera, so
 * the coil never leaves the panel.
 *
 *  - od:     the coil from above, slowly turning; tube and coil grow with OD.
 *  - wall:   close on the coil's outer cut end; wall to scale on 12.70 mm.
 *  - length: the coil from above, slowly turning; more tube = more turns.
 *  - temper: a standard coil whose outer end is pulled out straight and then
 *            bent into a tight U by hand, and back, on a loop: soft annealed
 *            tube bends freely.
 *
 * The coil that morphs is the new tab's own coil, so its copper never changes
 * look: only its tube is reshaped each frame. Its print fades in once it has
 * landed while the old print fades out at the start; the yellow end caps
 * shrink away into the wall close-up and grow back out of it.
 *
 * Imported only through a dynamic import() in SpecPreview3D.jsx.
 */
import * as THREE from "three";
import {
  BORE,
  FINISHES,
  applyFinish,
  buildCap,
  buildCoil,
  copperMaterial,
  finishEnvironment,
  orbitCamera,
  placeCap,
} from "./copperScene.js";
import {
  COIL_FIT,
  COIL_LENGTH_FIT,
  END_PRINT_FLIP,
  END_PRINT_TURN,
  boreRadius,
  coilLengthParams,
  coilODParams,
  coilParams,
} from "./specScene.js";

const WALL_REF_OD = 12.7;
const TEMPER_OD = 9.53;
const DURATION = 1.1; // seconds per tab change
const SPIN = 0.12; // rad/s, the idle turn of the OD and length coils
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t) => t * t * (3 - 2 * t);
const FROM_ABOVE = new THREE.Vector3(0, 4.4, 2.4).normalize();

/* ---------- Coil shapes ---------- */
const shapeFor = (tab, v) => {
  if (tab === "wall") return coilParams(WALL_REF_OD);
  if (tab === "length") return coilLengthParams(v.length);
  if (tab === "temper") return coilParams(TEMPER_OD);
  return coilODParams(v.od);
};
const lerpShape = (a, b, k) => ({
  tubeRadius: THREE.MathUtils.lerp(a.tubeRadius, b.tubeRadius, k),
  pitch: THREE.MathUtils.lerp(a.pitch, b.pitch, k),
  r0: THREE.MathUtils.lerp(a.r0, b.r0, k),
  turns: THREE.MathUtils.lerp(a.turns, b.turns, k),
});

// The spiral buildCoil sweeps, and its outer end, worked out directly.
const spiralCurve = ({ turns, r0, pitch }, stepsPerTurn) => {
  const steps = Math.max(8, Math.round(turns * stepsPerTurn));
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * turns * Math.PI * 2;
    const rad = r0 + (pitch * t) / (Math.PI * 2);
    pts.push(new THREE.Vector3(Math.cos(t) * rad, 0, Math.sin(t) * rad));
  }
  return { curve: new THREE.CatmullRomCurve3(pts, false, "centripetal"), steps };
};
const outerEnd = ({ turns, r0, pitch }) => {
  const t = turns * Math.PI * 2;
  const rad = r0 + pitch * turns;
  const pitchRate = pitch / (Math.PI * 2);
  return {
    point: new THREE.Vector3(Math.cos(t) * rad, 0, Math.sin(t) * rad),
    out: new THREE.Vector3(
      -Math.sin(t) * rad + Math.cos(t) * pitchRate,
      0,
      Math.cos(t) * rad + Math.sin(t) * pitchRate,
    ).normalize(),
    angle: t,
  };
};

/* ---------- Poses: coil turn and camera ----------
   yaw: the coil's turn about its axis (null = keep turning slowly). */
const poseFor = (tab, shape) => {
  if (tab === "wall") {
    // In front of the cut end, a little outside the coil and above it.
    const { point: end, out } = outerEnd(shape);
    const R = shape.tubeRadius;
    const outward = new THREE.Vector3(end.x, 0, end.z).normalize();
    return {
      yaw: 0,
      dir: out.clone().addScaledVector(outward, 0.55).add(new THREE.Vector3(0, 0.32, 0)).normalize(),
      target: end.clone().addScaledVector(out, -R * 2.2),
      fit: R * 4.2,
    };
  }
  if (tab === "temper") {
    // Outer end turned to the front, so the pulled-out end runs off left.
    const { angle } = outerEnd(shape);
    return {
      yaw: angle - Math.PI / 2,
      dir: new THREE.Vector3(0, 3.4, 2.6).normalize(),
      target: new THREE.Vector3(-0.1, 0, 0.3),
      fit: 2.35,
    };
  }
  return {
    yaw: null,
    dir: FROM_ABOVE,
    target: new THREE.Vector3(),
    fit: tab === "length" ? COIL_LENGTH_FIT : COIL_FIT,
  };
};

/* Panel band each tab frames into: px kept clear for the header (top) and
   the slider (bottom). */
const bandFor = (tab, small) => {
  if (tab === "wall") return { top: small ? 52 : 72, bottom: 0 };
  if (tab === "temper") return { top: small ? 52 : 72, bottom: small ? 8 : 16 };
  return { top: small ? 44 : 60, bottom: small ? 92 : 110 };
};

/* ---------- Pulled-out end ----------
   From the coil's outer end the tube runs straight on along its tangent,
   then bends through `bend` radians over its last BEND_LEN, curving away
   from the coil. `len` is how much has been pulled out so far. */
const TAIL_LEN = 1.4;
const BEND_LEN = 0.75;
const BEND_MAX = Math.PI * 1.05; // a tight U: soft tube bends freely
class TailCurve extends THREE.Curve {
  constructor(P, T, N) {
    super();
    this.P = P;
    this.T = T;
    this.N = N;
    this.len = 0.02;
    this.bend = 0;
  }

  getPoint(u, target = new THREE.Vector3()) {
    const S = Math.max(0.02, this.len);
    const s = u * S;
    const s0 = Math.max(0, S - BEND_LEN);
    target.copy(this.P).addScaledVector(this.T, Math.min(s, s0));
    if (s <= s0 || this.bend < 1e-4) return target.addScaledVector(this.T, Math.max(0, s - s0));
    const k = this.bend / BEND_LEN;
    const a = (s - s0) * k;
    return target.addScaledVector(this.T, Math.sin(a) / k).addScaledVector(this.N, (1 - Math.cos(a)) / k);
  }
}

export function mountCoilScene(container, { tab = "od", values = {}, animate = true } = {}) {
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

  const finish = FINISHES.soft;
  const scene = new THREE.Scene();
  const envTexture = finishEnvironment(renderer, finish);
  scene.environment = envTexture;
  scene.environmentIntensity = finish?.envIntensity ?? 1.5;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

  const disposeObject = (obj) => {
    obj.traverse((o) => {
      if (!o.geometry) return;
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.roughnessMap?.dispose();
      o.material.dispose();
    });
  };

  // The coil's turn about its axis.
  const holder = new THREE.Group();
  scene.add(holder);

  /* ---------- Full coil for a settled tab ---------- */
  let full = null; // { object, update?(value), tick?(seconds) }
  const buildFull = (t, v, shape) => {
    if (t === "wall") {
      /* A 1/2" coil seen close at its outer cut end. The coil's skin is open
         at the ends, so the end gets a ring face (the wall) and a short dark
         bore just inside it. A print sits just behind the end. */
      const built = buildCoil(maxAniso, {
        ...shape,
        radial: 128,
        endPrint: { gap: shape.tubeRadius * 1.2, turn: END_PRINT_TURN, flip: END_PRINT_FLIP },
      });
      built.caps.visible = false;
      const { curve, tubeRadius: R } = built;
      const end = curve.getPoint(1);
      const out = curve.getTangent(1);
      // Bore and ring are built in the end's own frame (cut face on z = 0,
      // tube running back down -z), so a morph can carry them on the end.
      const endQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), out);
      const toLocal = endQ.clone().invert();
      const boreLen = 0.03;
      const boreCurve = new THREE.CatmullRomCurve3(
        Array.from({ length: 25 }, (_, i) =>
          curve.getPointAt(1 - boreLen + (i / 24) * boreLen).sub(end).applyQuaternion(toLocal),
        ),
      );
      const bore = new THREE.Mesh(
        undefined,
        new THREE.MeshStandardMaterial({ color: BORE, metalness: 1, roughness: 0.5, side: THREE.BackSide }),
      );
      const ringMat = copperMaterial(false, maxAniso);
      ringMat.side = THREE.DoubleSide;
      const ring = new THREE.Mesh(undefined, ringMat);
      const endGroup = new THREE.Group();
      endGroup.add(bore, ring);
      endGroup.position.copy(end);
      endGroup.quaternion.copy(endQ);
      built.object.add(endGroup);
      const update = (w) => {
        const r = boreRadius(R, w, WALL_REF_OD);
        bore.geometry?.dispose();
        ring.geometry?.dispose();
        bore.geometry = new THREE.TubeGeometry(boreCurve, 64, r, 128, false);
        ring.geometry = new THREE.RingGeometry(r, R * 1.001, 128, 1);
      };
      update(v.wall);
      return { object: built.object, built, update, endGroup, capsHidden: true };
    }
    const built = buildCoil(maxAniso, shape);
    if (t !== "temper") return { object: built.object, built };

    // Temper: the outer end carries on as a pulled-out tail with a cap.
    const { curve, tubeRadius: R } = built;
    built.caps.children[1].visible = false;
    const P = curve.getPoint(1);
    const T = curve.getTangent(1).setY(0).normalize();
    const N = new THREE.Vector3(P.x, 0, P.z).projectOnPlane(T).normalize();
    const tailCurve = new TailCurve(P, T, N);
    const tubular = 96;
    const radial = 32;
    const tail = new THREE.Mesh(
      new THREE.TubeGeometry(tailCurve, tubular, R, radial, false),
      copperMaterial(true, maxAniso),
    );
    tail.material.side = THREE.DoubleSide;
    const cap = buildCap(R, "pu");
    built.object.add(tail, cap);
    const set = (len, bend) => {
      tailCurve.len = len;
      tailCurve.bend = bend;
      const geo = new THREE.TubeGeometry(tailCurve, tubular, R, radial, false);
      ["position", "normal"].forEach((k) => {
        tail.geometry.attributes[k].array.set(geo.attributes[k].array);
        tail.geometry.attributes[k].needsUpdate = true;
      });
      tail.geometry.computeBoundingSphere();
      geo.dispose();
      placeCap(cap, tailCurve.getPoint(1), tailCurve.getTangent(1));
    };
    /* Loop (seconds from settling): pull out 0-1.6, bend 1.6-3.2, hold,
       straighten 4.6-5.8, push back 5.8-7.2, rest to 8. */
    const PERIOD = 8;
    const tick = (sec) => {
      const s = sec % PERIOD;
      const pull = s < 1.6 ? smooth(s / 1.6) : s < 5.8 ? 1 : s < 7.2 ? 1 - smooth((s - 5.8) / 1.4) : 0;
      const bend =
        s < 1.6 ? 0 : s < 3.2 ? smooth((s - 1.6) / 1.6) : s < 4.6 ? 1 : s < 5.8 ? 1 - smooth((s - 4.6) / 1.2) : 0;
      set(0.02 + pull * (TAIL_LEN - 0.02), bend * BEND_MAX);
    };
    if (animate) tick(0);
    else set(TAIL_LEN, BEND_MAX);
    return {
      object: built.object,
      built,
      tick: animate ? tick : null,
      tail: tailCurve,
      set,
      tailMeshes: [tail, cap],
    };
  };
  const placeFull = (t, v, shape) => {
    if (full) {
      holder.remove(full.object);
      disposeObject(full.object);
    }
    full = buildFull(t, v, shape);
    full.shape = shape;
    if (finish) applyFinish(full.object, finish);
    holder.add(full.object);
    full.since = clock.elapsedTime;
  };

  /* ---------- Camera ---------- */
  const small = () => window.innerWidth < 640;
  const view = { w: 1, h: 1 };
  // Pose targets are in the coil's own frame; turn them with the coil's yaw.
  const worldOf = (p, yaw) => {
    if (yaw === null) return { dir: p.dir, target: p.target };
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    // Temper's view is already given in the panel's frame.
    if (p.world) return { dir: p.dir, target: p.target };
    return { dir: p.dir.clone().applyQuaternion(q), target: p.target.clone().applyQuaternion(q) };
  };
  const cameraFor = (p, band) => {
    const { dir, target } = worldOf(p, p.yaw);
    const bh = Math.max(1, view.h - band.top - band.bottom);
    const aspect = view.w / bh;
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const dist = p.fit / Math.sin(Math.min(vHalf, hHalf));
    return { position: target.clone().addScaledVector(dir, dist), target };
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
  let shape = shapeFor(state.tab, state.values);
  let pose = poseFor(state.tab, shape);
  if (state.tab === "temper") pose.world = true;
  let from = null; // { shape, yaw, camPos, target, band }
  let t = 1;
  let currentTarget = new THREE.Vector3();
  let currentBand = bandFor(state.tab, small());
  if (pose.yaw !== null) holder.rotation.y = pose.yaw;

  const settle = () => {
    currentBand = bandFor(state.tab, small());
    const cam = cameraFor(pose, currentBand);
    currentTarget = cam.target;
    setCamera(cam.position, cam.target, currentBand);
  };

  // Shortest way round from a to b.
  const yawTo = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));

  /* ---------- Morph ----------
     The new tab's coil is built at once and morphed from the shape on screen
     to its own; the old coil's print lingers a moment and fades. */
  let fading = null; // old coil: only its print, fading out
  let printIn = 1; // the settled coil's print fading in, 0..1
  const setPrintOpacity = (f, k) => f.built.prints.forEach((m) => (m.material.opacity = k));
  const dropFading = () => {
    if (!fading) return;
    holder.remove(fading.object);
    disposeObject(fading.object);
    fading = null;
  };
  const startChange = (prevTab, fromShape) => {
    from = {
      tab: prevTab,
      shape: fromShape,
      yaw: holder.rotation.y,
      camPos: camera.position.clone(),
      target: currentTarget.clone(),
      band: { ...currentBand },
    };
    dropFading();
    if (full) {
      // Keep only the old print, where it is, to fade out.
      fading = full;
      fading.object.traverse((o) => {
        if (o.isMesh && !fading.built.prints.includes(o)) o.visible = false;
      });
      full = null;
    }
    placeFull(state.tab, state.values, shape);
    full.restGeo = full.built.mesh.geometry;
    full.built.prints.forEach((m) => (m.visible = false));
    full.tailMeshes?.forEach((m) => (m.visible = false));
    full.built.caps.visible = true;
    full.built.caps.children.forEach((c) => (c.visible = true));
    printIn = 1;
    t = 0;
    morph(0);
  };

  // Reshape the new coil to `k` of the way from the old shape to its own.
  const morph = (k) => {
    const live = lerpShape(from.shape, shape, k);
    const { curve, steps } = spiralCurve(live, 90);
    const mesh = full.built.mesh;
    if (mesh.geometry !== full.restGeo) mesh.geometry.dispose();
    mesh.geometry = new THREE.TubeGeometry(curve, steps, live.tubeRadius, Math.min(full.built.radial, 64), false);
    const scale = live.tubeRadius / shape.tubeRadius;
    // Caps shrink away going into the wall close-up, grow coming out of it.
    let capK = 1;
    if (state.tab === "wall") capK = 1 - smooth(Math.min(1, k / 0.4));
    else if (from.tab === "wall") capK = smooth(Math.max(0, (k - 0.6) / 0.4));
    const [capA, capB] = full.built.caps.children;
    placeCap(capA, curve.getPoint(0), curve.getTangent(0).negate());
    placeCap(capB, curve.getPoint(1), curve.getTangent(1));
    capA.scale.setScalar(scale * capK);
    capB.scale.setScalar(scale * capK);
    full.built.caps.visible = capK > 0.01;
    if (full.endGroup) {
      full.endGroup.position.copy(curve.getPoint(1));
      full.endGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangent(1));
      full.endGroup.scale.setScalar(scale);
    }
  };

  const land = () => {
    // A slider moved mid-change: land on a coil built for the new value.
    if (full.shape !== shape) {
      placeFull(state.tab, state.values, shape);
      full.restGeo = full.built.mesh.geometry;
    }
    const mesh = full.built.mesh;
    if (mesh.geometry !== full.restGeo) mesh.geometry.dispose();
    mesh.geometry = full.restGeo;
    const [capA, capB] = full.built.caps.children;
    const curve = full.built.curve;
    placeCap(capA, curve.getPoint(0), curve.getTangent(0).negate());
    placeCap(capB, curve.getPoint(1), curve.getTangent(1));
    capA.scale.setScalar(1);
    capB.scale.setScalar(1);
    full.built.caps.visible = !full.capsHidden;
    if (full.tailMeshes) {
      capB.visible = false; // the pulled-out end's own cap takes over
      full.tailMeshes.forEach((m) => (m.visible = true));
    }
    if (full.endGroup) {
      full.endGroup.position.copy(curve.getPoint(1));
      full.endGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangent(1));
      full.endGroup.scale.setScalar(1);
    }
    full.built.prints.forEach((m) => (m.visible = true));
    setPrintOpacity(full, 0);
    printIn = 0;
    full.since = clock.elapsedTime;
  };

  const step = (dt) => {
    let busy = false;
    if (fading) {
      fading.k = (fading.k ?? 1) - dt / 0.25;
      if (fading.k <= 0) dropFading();
      else setPrintOpacity(fading, fading.k);
      busy = true;
    }
    if (printIn < 1 && full) {
      printIn = Math.min(1, printIn + dt / 0.4);
      setPrintOpacity(full, smooth(printIn));
      busy = true;
    }
    if (t >= 1 || !from) return busy;
    t = Math.min(1, t + dt / DURATION);
    const k = ease(t);
    if (t < 1) morph(k);
    if (pose.yaw !== null) holder.rotation.y = THREE.MathUtils.lerp(from.yaw, yawTo(from.yaw, pose.yaw), k);
    const band = bandFor(state.tab, small());
    currentBand = {
      top: THREE.MathUtils.lerp(from.band.top, band.top, k),
      bottom: THREE.MathUtils.lerp(from.band.bottom, band.bottom, k),
    };
    const cam = cameraFor(pose, currentBand);
    currentTarget = from.target.clone().lerp(cam.target, k);
    setCamera(orbitCamera(from.camPos, from.target, cam.position, cam.target, currentTarget, k), currentTarget, currentBand);
    if (t >= 1) {
      from = null;
      if (pose.yaw !== null) holder.rotation.y = pose.yaw;
      land();
      settle();
    }
    return true;
  };

  const apply = (next) => {
    const prev = state;
    state = { tab: next.tab, values: { ...next.values } };
    const tabChanged = state.tab !== prev.tab;
    // Mid slide-back: the morph that follows picks up the latest tab and values.
    if (retract) {
      shape = shapeFor(state.tab, state.values);
      pose = poseFor(state.tab, shape);
      if (state.tab === "temper") pose.world = true;
      return;
    }
    if (!tabChanged) {
      // Same tab, slider moved.
      if (state.tab === "wall") {
        if (full) full.update(state.values.wall);
        return;
      }
      const changed =
        (state.tab === "od" && prev.values.od !== state.values.od) ||
        (state.tab === "length" && prev.values.length !== state.values.length);
      if (!changed) return;
      shape = shapeFor(state.tab, state.values);
      pose = poseFor(state.tab, shape);
      if (t >= 1) placeFull(state.tab, state.values, shape);
      return;
    }
    // Mid-change, the morph starts from the shape on screen.
    const liveShape = from && t < 1 ? lerpShape(from.shape, shapeFor(prev.tab, prev.values), ease(t)) : null;
    shape = shapeFor(state.tab, state.values);
    pose = poseFor(state.tab, shape);
    if (state.tab === "temper") pose.world = true;
    if (!animate) {
      from = null;
      t = 1;
      if (pose.yaw !== null) holder.rotation.y = pose.yaw;
      placeFull(state.tab, state.values, shape);
      settle();
      return;
    }
    // A pulled-out end first slides back into the coil, then the morph runs.
    if (prev.tab === "temper" && full?.tail && full.tail.len > 0.03) {
      retract = { t: 0, len: full.tail.len, bend: full.tail.bend, prevTab: prev.tab, shape: shapeFor(prev.tab, prev.values) };
      return;
    }
    startChange(prev.tab, liveShape ?? shapeFor(prev.tab, prev.values));
  };

  let retract = null;
  const RETRACT = 0.35;
  const stepRetract = (dt) => {
    if (!retract) return false;
    retract.t = Math.min(1, retract.t + dt / RETRACT);
    const k = 1 - smooth(retract.t);
    full.set(0.02 + (retract.len - 0.02) * k, retract.bend * k);
    if (retract.t >= 1) {
      const { prevTab, shape: prevShape } = retract;
      retract = null;
      startChange(prevTab, prevShape);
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
    if (t >= 1) settle();
  };
  placeFull(state.tab, state.values, shape);
  resize();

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
    if (stepRetract(dt)) dirty = true;
    else if (step(dt)) dirty = true;
    if (animate) {
      // OD and length keep turning slowly, through changes into them too.
      if (pose.yaw === null) {
        holder.rotation.y += dt * SPIN;
        dirty = true;
      }
      if (full?.tick && !retract) {
        full.tick(clock.elapsedTime - full.since);
        dirty = true;
      }
    }
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    frame = requestAnimationFrame(loop);
  };
  loop();

  return {
    // next: { tab, values: { od, wall, length } }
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
      cancelAnimationFrame(frame);
      ro.disconnect();
      disposeObject(scene);
      envTexture.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
