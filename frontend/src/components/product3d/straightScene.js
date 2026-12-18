/**
 * One persistent 3D scene for the straight tube's "Scale Preview" panel.
 * The tube stays on screen while the spec tabs change: each tab is a pose
 * (how the tube lies, its size, where the camera is and which band of the
 * panel it frames), and switching tabs eases tube and camera from one pose
 * to the next, like a product page that turns the product to show each spec.
 *
 *  - od:     a long tube standing up, seen from above onto its open end,
 *            running off the bottom of the panel; radius follows the OD.
 *  - wall:   the viewer's tube lying down, coming in from the right, its open
 *            end near the middle; the wall is to scale on a 22.23 mm tube.
 *  - length: a capped tube lying level beside a 1.75 m person, with a
 *            dimension line and its length above it.
 *  - temper: a capped 3 m tube lying level that bends as far as its temper
 *            allows: Hard stays straight, Half Hard takes a gentle bend,
 *            Quarter Hard a tighter one.
 *
 * Imported only through a dynamic import() in SpecPreview3D.jsx.
 */
import * as THREE from "three";
import { FINISHES, applyFinish, buildBentTube, buildTube, finishEnvironment, orbitCamera } from "./copperScene.js";
import {
  LENGTH,
  LYING_R,
  STAND_L,
  STAND_L_OD,
  boreRadius,
  buildDimension,
  buildPerson,
  standingRadius,
  typicalWall,
} from "./specScene.js";

const WALL_REF_OD = 22.23;
const WALL_R = 0.29;
const WALL_L = 6.4;
const DURATION = 0.9; // seconds per tab change
// Total bend (radians) each temper shows: how far it can be formed.
export const TEMPER_BEND = { Hard: 0, "Half Hard": 0.8, "Quarter Hard": 1.8 };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// The viewer's resting orientation for a lying tube (buildTube's defaults).
const VIEWER_Q = new THREE.Quaternion()
  .setFromEuler(new THREE.Euler(0.3, 0.75, -0.1))
  .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
const STAND_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.55, 0));
const LEVEL_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));

/* A pose: the tube's geometry and placement, and the camera framing.
   band: px kept clear at the top (header) and bottom (slider), so wall and
   length sit between them while the OD tube runs the full panel. */
const poseFor = (tab, v, small) => {
  // Temper keeps more room at the bottom for its H / HH / QH toggle.
  const band =
    tab === "od"
      ? { top: 0, bottom: 0 }
      : tab === "temper"
        ? small
          ? { top: 48, bottom: 112 }
          : { top: 64, bottom: 136 }
        : small
          ? { top: 48, bottom: 96 }
          : { top: 64, bottom: 112 };
  if (tab === "temper") {
    // Ends drop as it bends; aim at the middle of the arc to keep it centred.
    const bend = TEMPER_BEND[v.temper] ?? 0;
    const drop = bend > 0 ? (3 / bend) * (1 - Math.cos(bend / 2)) : 0;
    return {
      R: 0.16,
      r: 0.14,
      L: 3,
      q: LEVEL_Q,
      pos: new THREE.Vector3(),
      caps: true,
      print: true,
      person: 0,
      bend,
      dir: new THREE.Vector3(0, 0.22, 1).normalize(),
      target: new THREE.Vector3(0, -drop / 2, 0),
      fit: small ? 2.05 : 1.85, // a little more margin on narrow phones
      widthOnly: true,
      band,
    };
  }
  if (tab === "od") {
    const R = standingRadius(v.od);
    return {
      R,
      r: R * (1 - typicalWall(v.od) / (v.od / 2)),
      L: STAND_L_OD,
      q: STAND_Q,
      pos: new THREE.Vector3(0, STAND_L / 2 - STAND_L_OD / 2, 0),
      caps: false,
      print: true,
      // Print just below the open top end, on the side facing the camera.
      printRound: 0.09,
      printStart: 0.12,
      person: 0,
      bend: 0,
      dir: new THREE.Vector3(0, 0.86, 0.51).normalize(),
      target: new THREE.Vector3(0, 0.15, 0),
      fit: 1.45,
      widthOnly: false,
      band,
    };
  }
  if (tab === "wall") {
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(VIEWER_Q);
    const end = axis.clone().multiplyScalar(WALL_L / 2);
    return {
      R: WALL_R,
      r: boreRadius(WALL_R, v.wall, WALL_REF_OD),
      L: WALL_L,
      q: VIEWER_Q,
      pos: new THREE.Vector3(),
      caps: false,
      print: true,
      // Print near the open end, on the upper side facing the camera.
      printRound: 0.15,
      printStart: 0.18,
      person: 0,
      bend: 0,
      dir: new THREE.Vector3(0, 1.2, 5).normalize().addScaledVector(axis, 0.75).normalize(),
      target: end.clone().lerp(end.clone().negate(), 0.1),
      fit: 0.78,
      widthOnly: false,
      band,
    };
  }
  const L = THREE.MathUtils.clamp(v.length, LENGTH.min, LENGTH.max) / 1000;
  return {
    R: LYING_R,
    r: LYING_R * 0.9,
    L,
    q: LEVEL_Q,
    pos: new THREE.Vector3(-3 + L / 2, 0, 0),
    caps: true,
    print: L > 1.2,
    person: 1,
    bend: 0,
    dir: new THREE.Vector3(0, 0.16, 1).normalize(),
    target: new THREE.Vector3(-0.3, 0.55, 0),
    fit: 4.05,
    widthOnly: true,
    band,
  };
};

export function mountStraightScene(container, { tab = "od", values, animate = true } = {}) {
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

  const finish = FINISHES.hard;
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

  // The rig carries the tube; its rotation, position and scale are the pose.
  const rig = new THREE.Group();
  scene.add(rig);
  let built = null;
  let builtKey = "";
  let builtR = 0;
  // bent: a bendable tube (temper, and changes into or out of it); otherwise
  // the viewer's straight tube with its open ends and bore.
  const build = (p, bent) => {
    // The wall (inner radius) is reshaped in place, not rebuilt: a rebuild
    // draws a fresh surface texture, so the skin would flicker as the wall
    // slider moves.
    const key = `${p.R}|${p.L}|${p.print}|${p.printRound}|${p.printStart}|${bent}`;
    if (built && key === builtKey) {
      built.caps.visible = p.caps;
      if (!bent && p.r !== builtR) {
        built.setInner(p.r);
        builtR = p.r;
      }
      return;
    }
    if (built) {
      rig.remove(built.object);
      disposeObject(built.object);
    }
    built = bent
      ? buildBentTube(maxAniso, { R: p.R, L: p.L, bend: currentBend, print: p.print })
      : buildTube(maxAniso, {
          R: p.R,
          r: p.r,
          L: p.L,
          print: p.print,
          ...(p.printRound !== undefined && { printRound: p.printRound, printStart: p.printStart }),
        });
    if (finish) applyFinish(built.object, finish);
    built.object.rotation.set(0, 0, 0);
    built.tube.rotation.set(0, 0, 0);
    built.caps.visible = p.caps;
    rig.add(built.object);
    builtKey = key;
    builtR = p.r;
  };

  // Person and dimension line: shown for length only, faded in and out.
  const person = buildPerson();
  scene.add(person);
  let dim = null;
  let dimL = -1;
  const setDim = (L) => {
    if (L === dimL) return;
    if (dim) {
      scene.remove(dim);
      disposeObject(dim);
    }
    dim = buildDimension(L);
    scene.add(dim);
    dimL = L;
  };
  const setPersonOpacity = (k) => {
    [person, dim].forEach((o) =>
      o?.traverse((m) => {
        if (!m.material) return;
        m.material.transparent = true;
        m.material.opacity = k;
      }),
    );
    person.visible = k > 0.01;
    if (dim) dim.visible = k > 0.01;
  };

  /* ---------- Camera ---------- */
  const small = () => window.innerWidth < 640;
  const view = { w: 1, h: 1 };
  // Camera position for a pose, at the current canvas size.
  const cameraFor = (p, band) => {
    const bh = Math.max(1, view.h - band.top - band.bottom);
    const aspect = view.w / bh;
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const dist = p.widthOnly ? p.fit / Math.tan(hHalf) : p.fit / Math.sin(Math.min(vHalf, hHalf));
    return p.target.clone().addScaledVector(p.dir, dist);
  };
  const setCamera = (position, target, band) => {
    const bh = Math.max(1, view.h - band.top - band.bottom);
    camera.aspect = view.w / bh;
    // The band is the "frame"; the canvas extends past it above and below.
    camera.setViewOffset(view.w, bh, 0, -band.top, view.w, view.h);
    camera.updateProjectionMatrix();
    camera.position.copy(position);
    camera.lookAt(target);
  };

  /* ---------- State and transitions ---------- */
  let state = { tab, values: { ...values } };
  let pose = poseFor(state.tab, state.values, small());
  let from = null; // { q, pos, scale, camPos, target, band, person } at the start of a change
  let t = 1; // progress of the current change, 0..1

  // Where things are now (mid-change included), to start a new change from.
  const snapshot = () => ({
    q: rig.quaternion.clone(),
    pos: rig.position.clone(),
    R: built ? (built.tubeR ?? pose.R) * rig.scale.x : pose.R,
    L: built ? (built.tubeL ?? pose.L) * rig.scale.y : pose.L,
    camPos: camera.position.clone(),
    target: currentTarget.clone(),
    band: { ...currentBand },
    person: currentPerson,
    bend: currentBend,
  });
  let currentTarget = pose.target.clone();
  let currentBand = { ...pose.band };
  let currentPerson = pose.person;
  let currentBend = pose.bend;

  const settle = () => {
    currentBend = pose.bend;
    build(pose, state.tab === "temper");
    built.setBend?.(pose.bend);
    built.tubeR = pose.R;
    built.tubeL = pose.L;
    rig.quaternion.copy(pose.q);
    rig.position.copy(pose.pos);
    rig.scale.set(1, 1, 1);
    if (pose.person) setDim(pose.L);
    currentTarget = pose.target.clone();
    currentBand = { ...pose.band };
    currentPerson = pose.person;
    setPersonOpacity(currentPerson);
    setCamera(cameraFor(pose, pose.band), pose.target, pose.band);
  };

  const step = (dt) => {
    if (t >= 1 || !from) return false;
    t = Math.min(1, t + dt / DURATION);
    const k = ease(t);
    rig.quaternion.slerpQuaternions(from.q, pose.q, k);
    rig.position.lerpVectors(from.pos, pose.pos, k);
    // The new geometry is already built; scale it from the old size to 1.
    const sR = THREE.MathUtils.lerp(from.R / pose.R, 1, k);
    const sL = THREE.MathUtils.lerp(from.L / pose.L, 1, k);
    rig.scale.set(sR, sL, sR);
    currentBand = {
      top: THREE.MathUtils.lerp(from.band.top, pose.band.top, k),
      bottom: THREE.MathUtils.lerp(from.band.bottom, pose.band.bottom, k),
    };
    currentTarget = from.target.clone().lerp(pose.target, k);
    currentPerson = THREE.MathUtils.lerp(from.person, pose.person, k);
    currentBend = THREE.MathUtils.lerp(from.bend, pose.bend, k);
    built.setBend?.(currentBend);
    setPersonOpacity(currentPerson);
    const camPos = orbitCamera(from.camPos, from.target, cameraFor(pose, currentBand), pose.target, currentTarget, k);
    setCamera(camPos, currentTarget, currentBand);
    if (t >= 1) {
      from = null;
      settle();
    }
    return true;
  };

  // Apply a new tab or slider value.
  const apply = (next) => {
    // A new temper re-bends the tube, so it eases like a tab change.
    const tabChanged =
      next.tab !== state.tab || (next.tab === "temper" && next.values.temper !== state.values.temper);
    const prevTab = state.tab;
    state = { tab: next.tab, values: { ...next.values } };
    const nextPose = poseFor(state.tab, state.values, small());
    if (!tabChanged && t >= 1) {
      // Same tab, slider moved: reshape in place.
      pose = nextPose;
      settle();
      return;
    }
    if (!tabChanged) {
      // Slider moved mid-change: aim the running change at the new size.
      pose = nextPose;
      build(pose, builtKey.endsWith("true"));
      built.tubeR = pose.R;
      built.tubeL = pose.L;
      if (pose.person) setDim(pose.L);
      return;
    }
    from = { ...snapshot(), tab: prevTab };
    pose = nextPose;
    // Into or out of temper, the bendable tube carries the change, so it
    // straightens or bends on the way rather than snapping.
    build(pose, state.tab === "temper" || from.tab === "temper");
    built.tubeR = pose.R;
    built.tubeL = pose.L;
    if (pose.person || from.person > 0) setDim(pose.person ? pose.L : dimL > 0 ? dimL : 1);
    if (!animate) {
      from = null;
      t = 1;
      settle();
      return;
    }
    t = 0;
  };

  /* ---------- Size, loop ---------- */
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    view.w = w;
    view.h = h;
    if (t >= 1) {
      pose = poseFor(state.tab, state.values, small());
      settle();
    }
  };
  build(pose, state.tab === "temper");
  built.tubeR = pose.R;
  built.tubeL = pose.L;
  resize();
  settle();

  const clock = new THREE.Clock();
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
    if (step(dt)) dirty = true;
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    frame = requestAnimationFrame(loop);
  };
  loop();

  return {
    // next: { tab, values: { od, wall, length, temper } }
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
