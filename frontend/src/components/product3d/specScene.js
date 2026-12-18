/**
 * Small three.js scenes for the "Scale Preview" panels on the product pages.
 * Imported only through a dynamic import() in SpecPreview3D.jsx, and shares
 * three.js and the models with the product 3D viewer.
 *
 *  - "coilOD": a pancake coil whose tube thickens with the chosen OD. The
 *    number of turns stays the same, so the coil grows outward with the tube;
 *    the camera is set for the largest size, so the growth shows.
 *  - "wall", soft (coil page): a still, low close-up of a coil's cut end,
 *    the rest of the coil running out of frame.
 *  - "wall", hard (straight tube page): a straight tube standing up, seen
 *    from above onto its open end.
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
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BORE, COPPER, buildCoil, buildTube, copperMaterial } from "./copperScene.js";

/* ---------- Sizes ---------- */
const OD_MIN = 4.76;
const OD_MAX = 22.23;
const COIL_TURNS = 11;
const COIL_R0 = 0.8;
const tubeRadiusFor = (od) => {
  const k = THREE.MathUtils.clamp((od - OD_MIN) / (OD_MAX - OD_MIN), 0, 1);
  return 0.02 + k * 0.058;
};
const coilParams = (od) => {
  const tubeRadius = tubeRadiusFor(od);
  return { tubeRadius, pitch: tubeRadius * 2.18, turns: COIL_TURNS, r0: COIL_R0 };
};
const COIL_FIT = COIL_R0 + COIL_TURNS * tubeRadiusFor(OD_MAX) * 2.18 + 0.1;

const boreRadius = (R, wall, refOD) => R * Math.max(0.2, 1 - wall / (refOD / 2));

// Straight tube OD 6-130 mm: on-screen radius on a square-root curve, so the
// small sizes still read while 130 mm is clearly the giant.
const STRAIGHT_OD = { min: 6, max: 130 };
const standingRadius = (od) => {
  const k = THREE.MathUtils.clamp((od - STRAIGHT_OD.min) / (STRAIGHT_OD.max - STRAIGHT_OD.min), 0, 1);
  return 0.1 + Math.sqrt(k) * 0.52;
};
// Typical wall for a given OD (the range runs 0.70 mm to 3.25 mm).
const typicalWall = (od) => THREE.MathUtils.clamp(0.7 + (od - 6) * 0.021, 0.7, 3.25);
const STAND_L = 2.6; // standing tube length

const LENGTH = { min: 300, max: 6000 }; // mm; drawn at 1 unit per metre
const LYING_R = 0.13; // exaggerated so a 22 mm tube reads beside a 6 m ruler

/* Metre ruler on the floor in front of the lying tube: ticks every 0.5 m,
   numbers every metre. */
const buildRuler = (maxAniso) => {
  const metres = 6;
  const canvas = document.createElement("canvas");
  const pxPerM = 320;
  canvas.width = metres * pxPerM + 80;
  canvas.height = 150;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(39,39,39,0.55)";
  ctx.strokeStyle = "rgba(39,39,39,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 10);
  ctx.lineTo(40 + metres * pxPerM, 10);
  ctx.stroke();
  ctx.font = "500 56px 'Albert Sans', Arial, sans-serif";
  ctx.textAlign = "center";
  for (let i = 0; i <= metres * 2; i += 1) {
    const x = 40 + (i / 2) * pxPerM;
    const whole = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, whole ? 48 : 32);
    ctx.stroke();
    if (whole) ctx.fillText(`${i / 2} m`, x, 118);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  const w = canvas.width / pxPerM;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, canvas.height / pxPerM),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  plane.rotation.x = -Math.PI / 2;
  // Ruler zero at x = -3 (the tube's fixed end), lying just in front of it.
  plane.position.set(-3 - 40 / pxPerM + w / 2, -LYING_R, LYING_R + 0.05 + canvas.height / pxPerM / 2);
  return plane;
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
  // Same lighting and copper finish as the product 3D viewer.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = envTexture;
  scene.environmentIntensity = 1.5;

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
    holder.add(current.object);
  };

  let apply = () => {};

  if (mode === "coilOD") {
    apply = swap((od) => {
      const built = buildCoil(maxAniso, coilParams(od));
      return built;
    });
    dir = new THREE.Vector3(0, 4.4, 2.4).normalize(); // from above, like the coil photo
    fit = COIL_FIT;
  } else if (mode === "wall" && !hard) {
    /* Soft wall: a 1/2" coil, still, seen low and close at its outer cut end.
       The coil's skin is open at the ends, so the end gets a ring face (the
       wall) and a short dark bore just inside it. */
    const built = buildCoil(maxAniso, { ...coilParams(refOD), radial: 128 });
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
    const boreMat = new THREE.MeshStandardMaterial({
      color: BORE,
      metalness: 0.9,
      roughness: 0.6,
      envMapIntensity: 0.35,
      side: THREE.BackSide,
    });
    // The cut face: the same copper as the skin.
    const ringMat = copperMaterial(false, maxAniso, COPPER);
    ringMat.side = THREE.DoubleSide;
    const bore = new THREE.Mesh(undefined, boreMat);
    const ring = new THREE.Mesh(undefined, ringMat);
    ring.position.copy(end);
    ring.quaternion.copy(along);
    built.object.add(bore, ring);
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
  } else if (mode === "wall" || mode === "tubeOD") {
    /* A straight tube standing up, seen from above onto its open end; the
       print runs down the side facing the viewer. */
    const make = (R, r) => {
      const built = buildTube(maxAniso, { R, r, L: STAND_L });
      built.caps.visible = false;
      built.tube.rotation.set(0, 0, 0);
      built.object.rotation.set(0, -0.55, 0);
      return built;
    };
    if (mode === "wall") {
      const R = 0.42;
      const built = make(R, boreRadius(R, value, refOD));
      current = built;
      holder.add(built.object);
      apply = (wall) => built.setInner(boreRadius(R, wall, refOD));
      target = new THREE.Vector3(0, 0.25, 0);
      fit = 1.25;
    } else {
      apply = swap((od) => {
        const R = standingRadius(od);
        return make(R, R * (1 - typicalWall(od) / (od / 2)));
      });
      target = new THREE.Vector3(0, 0.15, 0);
      fit = 1.45;
    }
    dir = new THREE.Vector3(0, 0.86, 0.51).normalize();
  } else {
    /* Length: a tube lying along X from a fixed end at x = -3, on a ruler. */
    holder.add(buildRuler(maxAniso));
    apply = swap((mm) => {
      const L = THREE.MathUtils.clamp(mm, LENGTH.min, LENGTH.max) / 1000;
      const built = buildTube(maxAniso, { R: LYING_R, r: LYING_R * 0.9, L, print: L > 1.2 });
      built.caps.visible = true;
      built.tube.rotation.set(0, 0, Math.PI / 2);
      built.object.rotation.set(0, 0, 0);
      built.object.position.set(-3 + L / 2, 0, 0);
      return built;
    });
    // Three-quarter view from the zero end, so the length recedes a little.
    dir = new THREE.Vector3(-0.35, 0.9, 1).normalize();
    target = new THREE.Vector3(0.1, 0, 0.3);
    fit = 3.8;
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

  // Only the OD coil moves (a slow turn on its axis); the others are still
  // and redraw only when something changes. Slider input is applied at most
  // once per frame.
  const spins = mode === "coilOD" && animate;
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
