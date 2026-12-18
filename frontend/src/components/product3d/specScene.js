/**
 * Small three.js scenes for the "Scale Preview" panels on the product pages.
 * Imported only through a dynamic import() in SpecPreview3D.jsx, and shares
 * three.js and the models with the product 3D viewer.
 *
 *  - "coilOD": a pancake coil that grows with the chosen OD while keeping
 *    the 9.53 mm coil's proportions; the camera is set for the largest size,
 *    so the growth shows.
 *  - "wall", soft (coil page): a still, low close-up of a coil's cut end,
 *    the rest of the coil running out of frame.
 *  - "wall", hard (straight tube page): a straight tube lying down, coming
 *    in from the right with its open end near the middle.
 *  - "tubeOD": the same standing tube, its diameter following the OD.
 *  - "tubeLength": a tube lying on a metre ruler, its length following the
 *    slider.
 *  In the wall views the wall is to scale for a tube of refOD mm: the bore
 *  radius is R * (1 - wall / (refOD / 2)).
 *
 * Lighting and copper finish are the product 3D viewer's.
 *
 * mountSpecScene(container, { mode, value, refOD, hard, animate })
 *   -> { update(value), setActive(on), dispose() }
 * No controls: each panel is driven by its slider, so the canvas never
 * captures scrolling or dragging.
 */
import * as THREE from "three";
import {
  BORE,
  FINISHES,
  applyFinish,
  buildBentTube,
  buildCoil,
  buildTube,
  copperMaterial,
  finishEnvironment,
} from "./copperScene.js";

/* ---------- Sizes ---------- */
const OD_MIN = 4.76;
const OD_MAX = 22.23;
const COIL_TURNS = 11;
const COIL_R0 = 0.8;
export const tubeRadiusFor = (od) => {
  const k = THREE.MathUtils.clamp((od - OD_MIN) / (OD_MAX - OD_MIN), 0, 1);
  return 0.02 + k * 0.058;
};
export const coilParams = (od) => {
  const tubeRadius = tubeRadiusFor(od);
  return { tubeRadius, pitch: tubeRadius * 2.18, turns: COIL_TURNS, r0: COIL_R0 };
};
/* The OD preview: the tube thickens and the coil grows outward with the OD
   (the outer size grows as with a constant 11 turns), while the hole stays
   the same share of the coil as on the 9.53 mm coil. Thicker tube therefore
   means fewer turns, as on real coils. */
const COIL_REF_OD = 9.53;
const outerFor = (od) => {
  const tr = tubeRadiusFor(od);
  return COIL_R0 + COIL_TURNS * tr * 2.18 + tr;
};
const HOLE_SHARE = COIL_R0 / outerFor(COIL_REF_OD);
export const coilODParams = (od) => {
  const tubeRadius = tubeRadiusFor(od);
  const pitch = tubeRadius * 2.18;
  const outer = outerFor(od);
  const r0 = outer * HOLE_SHARE;
  const turns = Math.max(3, Math.round((outer - r0 - tubeRadius) / pitch));
  return { tubeRadius, pitch, turns, r0 };
};
export const COIL_FIT = outerFor(OD_MAX) + 0.1;

/* Coil length: a 9.53 mm coil wound from `m` metres of tube. The hole stays
   put and more tube means more turns outward, as on a real coil. Scaled so
   the standard 15.24 m coil has the OD view's 11 turns. */
export const COIL_LENGTH = { min: 3, max: 16, standard: 15.24 };
export const coilLengthParams = (m) => {
  const tubeRadius = tubeRadiusFor(COIL_REF_OD);
  const pitch = tubeRadius * 2.18;
  const r0 = COIL_R0;
  // Spiral length for n turns, and its inverse.
  const spiral = (n) => 2 * Math.PI * n * r0 + Math.PI * pitch * n * n;
  const want = spiral(COIL_TURNS) * (m / COIL_LENGTH.standard);
  const n = (-2 * Math.PI * r0 + Math.sqrt((2 * Math.PI * r0) ** 2 + 4 * Math.PI * pitch * want)) / (2 * Math.PI * pitch);
  // One print per 10 ft (3.048 m) of tube.
  const printCount = Math.max(1, Math.round(m / 3.048));
  return { tubeRadius, pitch, r0, turns: Math.max(1, Math.round(n * 90) / 90), printCount };
};
export const COIL_LENGTH_FIT = (() => {
  const p = coilLengthParams(COIL_LENGTH.max);
  return p.r0 + p.turns * p.pitch + p.tubeRadius + 0.1;
})();

export const END_PRINT_TURN = 0.49;
export const END_PRINT_FLIP = true;

// Coil temper: a soft tube curling into a U and back (radians of bend).
const CURL_MAX = 3;

export const boreRadius = (R, wall, refOD) => R * Math.max(0.2, 1 - wall / (refOD / 2));

// Straight tube OD 6-130 mm: on-screen radius on a square-root curve, so the
// small sizes still read while 130 mm is clearly the giant.
const STRAIGHT_OD = { min: 6, max: 130 };
export const standingRadius = (od) => {
  const k = THREE.MathUtils.clamp((od - STRAIGHT_OD.min) / (STRAIGHT_OD.max - STRAIGHT_OD.min), 0, 1);
  return 0.1 + Math.sqrt(k) * 0.52;
};
// Typical wall for a given OD (the range runs 0.70 mm to 3.25 mm).
export const typicalWall = (od) => THREE.MathUtils.clamp(0.7 + (od - 6) * 0.021, 0.7, 3.25);
export const STAND_L = 2.6; // reference length the OD view is framed on
export const STAND_L_OD = 8; // the OD tube's real length: it runs off the bottom

export const LENGTH = { min: 300, max: 6000 }; // mm; drawn at 1 unit per metre
export const LYING_R = 0.13; // exaggerated so a 22 mm tube reads beside a 6 m ruler

/* A person for scale, as a flat soft-grey silhouette standing at the
   tube's fixed end: 1.75 m tall, so the tube reads against a human. */
const PERSON_H = 1.75;
export const buildPerson = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 700;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#D9CEC3";
  const pill = (x, y, w, h) => {
    const r = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  ctx.beginPath();
  ctx.arc(100, 52, 44, 0, Math.PI * 2); // head
  ctx.fill();
  pill(46, 104, 108, 290); // torso
  pill(14, 116, 34, 250); // arms
  pill(152, 116, 34, 250);
  pill(52, 360, 44, 340); // legs
  pill(104, 360, 44, 340);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const w = (PERSON_H * canvas.width) / canvas.height;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, PERSON_H),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  plane.position.set(-3 - 0.5, -LYING_R + PERSON_H / 2, 0);
  return plane;
};

/* Dimension line above the tube: end ticks and the length in metres, like a
   drawing's dimension. Rebuilt with the tube. */
export const buildDimension = (L) => {
  const group = new THREE.Group();
  const y = LYING_R + 0.28;
  const mat = new THREE.LineBasicMaterial({ color: 0x8a7f76 });
  const pts = [
    [-3, y - 0.12], [-3, y + 0.12], [-3, y], [-3 + L, y], [-3 + L, y + 0.12], [-3 + L, y - 0.12],
  ].map(([x, yy]) => new THREE.Vector3(x, yy, 0));
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#5f5650";
  ctx.font = "500 76px 'Albert Sans', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${(L).toFixed(L < 1 ? 2 : 1)} m`, 256, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.3),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  label.position.set(-3 + Math.max(L, 0.9) / 2, y + 0.26, 0);
  group.add(label);
  return group;
};

export function mountSpecScene(
  container,
  { mode = "wall", value, refOD = 22.23, hard = false, animate = true } = {},
) {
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

  const scene = new THREE.Scene();
  // Same finish as the product 3D viewer: soft coil finish for the coil
  // views, hard tube finish for the straight tube views.
  const soft = ["coilOD", "coilLength", "coilTemper"].includes(mode) || (mode === "wall" && !hard);
  const finish = soft ? FINISHES.soft : FINISHES.hard;
  const envTexture = finishEnvironment(renderer, finish);
  scene.environment = envTexture;
  scene.environmentIntensity = finish?.envIntensity ?? 1.5;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  const holder = new THREE.Group(); // turned by the coil's idle animation
  scene.add(holder);

  const disposeObject = (obj) => {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.roughnessMap?.dispose();
      o.material.dispose();
    });
  };

  // Framing: look at `target` from direction `dir`, backed off so a sphere of
  // radius `fit` around the target fills the frame at any aspect.
  let target = new THREE.Vector3();
  let dir = new THREE.Vector3(0, 0, 1);
  let fit = 1;
  let widthOnly = false; // long, thin subjects: fit the width alone
  const place = () => {
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    const dist = widthOnly ? fit / Math.tan(hHalf) : fit / Math.sin(Math.min(vHalf, hHalf));
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
  };

  // A model rebuilt per value: `make(value)` returns a built object.
  let current = null;
  const swap = (make) => (v) => {
    if (current) {
      holder.remove(current.object);
      disposeObject(current.object);
    }
    current = make(v);
    if (finish) applyFinish(current.object, finish);
    holder.add(current.object);
  };

  let apply = () => {};

  if (mode === "coilOD") {
    apply = swap((od) => buildCoil(maxAniso, coilODParams(od)));
    dir = new THREE.Vector3(0, 4.4, 2.4).normalize(); // from above, like the coil photo
    fit = COIL_FIT;
  } else if (mode === "coilLength") {
    apply = swap((m) => buildCoil(maxAniso, coilLengthParams(m)));
    dir = new THREE.Vector3(0, 4.4, 2.4).normalize();
    fit = COIL_LENGTH_FIT;
  } else if (mode === "coilTemper") {
    // A 3 m soft tube lying level, curling into a U and back to show it
    // bends freely by hand. Built once; only its bend changes.
    current = buildBentTube(maxAniso, { R: 0.16, L: 3, bend: animate ? 0 : 2.2 });
    if (finish) applyFinish(current.object, finish);
    current.object.rotation.z = Math.PI / 2;
    holder.add(current.object);
    dir = new THREE.Vector3(0, 0.22, 1).normalize();
    target = new THREE.Vector3(0, -0.45, 0);
    fit = 1.85;
    widthOnly = true;
  } else if (mode === "wall" && !hard) {
    /* Soft wall: a 1/2" coil, still, seen low and close at its outer cut end.
       The coil's skin is open at the ends, so the end gets a ring face (the
       wall) and a short dark bore just inside it. */
    // A print just behind the cut end, on the top side, so it shows here.
    const tr = coilParams(refOD).tubeRadius;
    const built = buildCoil(maxAniso, {
      ...coilParams(refOD),
      radial: 128,
      endPrint: { gap: tr * 1.2, turn: END_PRINT_TURN, flip: END_PRINT_FLIP },
    });
    built.caps.visible = false;
    current = built;
    holder.add(built.object);
    const { curve, tubeRadius: R } = built;
    const end = curve.getPoint(1);
    const out = curve.getTangent(1); // pointing out of the open end
    const along = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), out);
    const boreLen = 0.03; // fraction of the coil's length: several tube diameters
    const boreCurve = new THREE.CatmullRomCurve3(
      Array.from({ length: 25 }, (_, i) => curve.getPointAt(1 - boreLen + (i / 24) * boreLen)),
    );
    // Inside shaded exactly as the straight tube's bore: deep copper in
    // shadow that still picks up the light, not a flat black hole.
    const boreMat = new THREE.MeshStandardMaterial({ color: BORE, metalness: 1, roughness: 0.5, side: THREE.BackSide });
    const ringMat = copperMaterial(false, maxAniso);
    ringMat.side = THREE.DoubleSide;
    const bore = new THREE.Mesh(undefined, boreMat);
    const ring = new THREE.Mesh(undefined, ringMat);
    ring.position.copy(end);
    ring.quaternion.copy(along);
    built.object.add(bore, ring);
    if (finish) applyFinish(built.object, finish);
    apply = (wall) => {
      const r = boreRadius(R, wall, refOD);
      bore.geometry?.dispose();
      ring.geometry?.dispose();
      bore.geometry = new THREE.TubeGeometry(boreCurve, 64, r, 128, false);
      ring.geometry = new THREE.RingGeometry(r, R * 1.001, 128, 1);
    };
    apply(value);
    // Camera: in front of the end, a little outside the coil and above it.
    const outward = new THREE.Vector3(end.x, 0, end.z).normalize();
    dir = out.clone().addScaledVector(outward, 0.55).add(new THREE.Vector3(0, 0.32, 0)).normalize();
    target = end.clone().addScaledVector(out, -R * 2.2);
    fit = R * 4.2;
  } else if (mode === "wall") {
    /* Hard wall: the viewer's straight tube (print included), still, lying
       down at the viewer's angle. It comes in from the right edge and its
       near open end sits near the middle of the panel. */
    const R = 0.29;
    const built = buildTube(maxAniso, { R, r: boreRadius(R, value, refOD), L: 6.4 });
    built.caps.visible = false;
    current = built;
    holder.add(built.object);
    holder.updateMatrixWorld(true);
    const end = built.tube.localToWorld(new THREE.Vector3(0, built.L / 2, 0));
    const far = built.tube.localToWorld(new THREE.Vector3(0, -built.L / 2, 0));
    // Between the viewer's camera angle and the tube's own axis, so the open
    // end faces the viewer the way it does after a turn in the viewer.
    const axis = end.clone().sub(far).normalize();
    dir = new THREE.Vector3(0, 1.2, 5).normalize().addScaledVector(axis, 0.75).normalize();
    target = end.clone().lerp(far, 0.1);
    fit = 0.78;
    apply = (wall) => built.setInner(boreRadius(R, wall, refOD));
  } else if (mode === "tubeOD") {
    /* A straight tube standing up, seen from above onto its open end; the
       print runs down the side facing the viewer. The tube is long and its
       top stays put, so it runs down past the bottom of the panel. */
    apply = swap((od) => {
      const R = standingRadius(od);
      const built = buildTube(maxAniso, { R, r: R * (1 - typicalWall(od) / (od / 2)), L: STAND_L_OD });
      built.caps.visible = false;
      built.tube.rotation.set(0, 0, 0);
      built.object.rotation.set(0, -0.55, 0);
      built.object.position.y = STAND_L / 2 - STAND_L_OD / 2;
      return built;
    });
    target = new THREE.Vector3(0, 0.15, 0);
    fit = 1.45;
    dir = new THREE.Vector3(0, 0.86, 0.51).normalize();
  } else {
    /* Length: a capped tube lying from a fixed end at x = -3, beside a
       1.75 m person, with a dimension line and its length above it. */
    holder.add(buildPerson());
    let dim = null;
    apply = swap((mm) => {
      const L = THREE.MathUtils.clamp(mm, LENGTH.min, LENGTH.max) / 1000;
      const built = buildTube(maxAniso, { R: LYING_R, r: LYING_R * 0.9, L, print: L > 1.2 });
      built.caps.visible = true;
      built.tube.rotation.set(0, 0, Math.PI / 2);
      built.object.rotation.set(0, 0, 0);
      built.object.position.set(-3 + L / 2, 0, 0);
      if (dim) {
        holder.remove(dim);
        disposeObject(dim);
      }
      dim = buildDimension(L);
      holder.add(dim);
      return built;
    });
    // Side-on and a little above, so the person stands up straight
    // and the full 6 m fits across the panel.
    dir = new THREE.Vector3(0, 0.16, 1).normalize(); // square-on, so the tube lies level
    target = new THREE.Vector3(-0.3, 0.55, 0);
    fit = 4.05;
    widthOnly = true;
  }
  if (!current) apply(value);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    place();
  };
  resize();

  // The OD and length coils turn slowly on their axis and the temper tube
  // curls; the others are still
  // and redraw only when something changes. Slider input is applied at most
  // once per frame.
  const spins = (mode === "coilOD" || mode === "coilLength") && animate;
  const curls = mode === "coilTemper" && animate;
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
    if (pending !== null) {
      apply(pending);
      pending = null;
      dirty = true;
    }
    if (spins) {
      holder.rotation.y = clock.getElapsedTime() * 0.12;
      dirty = true;
    }
    if (curls) {
      current.setBend(CURL_MAX * (0.5 - 0.5 * Math.cos(clock.getElapsedTime() * 0.9)));
      dirty = true;
    }
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    frame = requestAnimationFrame(loop);
  };
  loop();

  return {
    update(next) {
      pending = next;
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) {
        clock.start();
        dirty = true;
        loop();
      } else {
        clock.stop();
        cancelAnimationFrame(frame);
      }
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      disposeObject(holder);
      envTexture.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
