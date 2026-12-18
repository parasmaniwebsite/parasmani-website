/**
 * Small three.js scenes for the "Scale Preview" panels on the product pages.
 * Imported only through a dynamic import() in SpecPreview3D.jsx, and shares
 * three.js, the copper materials and the models with the product 3D viewer.
 *
 *  - "coilOD": a pancake coil whose tube gets thicker with the chosen outer
 *    diameter. The number of turns stays the same, so the coil grows outward
 *    with the tube instead of looking shorter; the camera is set for the
 *    largest size, so the growth shows.
 *  - "wall", soft (coil page): a still close-up of a coil's cut end at a low
 *    angle, the rest of the coil running out of frame.
 *  - "wall", hard (straight tube page): the viewer's straight tube, still, at
 *    the viewer's angle, framed on its open end.
 *  In both wall views the wall is to scale for a tube of refOD mm: the bore
 *  radius is R * (1 - wall / (refOD / 2)).
 *
 * mountSpecScene(container, { mode, value, refOD, hard, animate })
 *   -> { update(value), setActive(on), dispose() }
 * No controls: the panel is driven by its slider, so the canvas never
 * captures scrolling or dragging.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BORE, COPPER, buildCoil, buildTube, copperMaterial } from "./copperScene.js";

/* ---------- Coil OD ---------- */
const OD_MIN = 4.76;
const OD_MAX = 22.23;
const COIL_TURNS = 11;
const COIL_R0 = 0.8;
// Tube radius follows the OD, a little exaggerated at the thin end so the
// smallest tube still reads.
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
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 1.5;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  const holder = new THREE.Group(); // turned by the coil's idle animation
  scene.add(holder);

  const owned = []; // everything to dispose
  const disposeObject = (obj) => {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.roughnessMap?.dispose();
      o.material.dispose();
    });
  };

  // Framing: the camera looks at `target` from direction `dir`, backed off so
  // a sphere of `fit` around the target fills the frame at any aspect.
  let target = new THREE.Vector3();
  let dir = new THREE.Vector3(0, 0, 1);
  let fit = 1;
  const place = () => {
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    const dist = fit / Math.sin(Math.min(vHalf, hHalf));
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
  };

  let update = () => {};

  if (mode === "coilOD") {
    let built = null;
    const show = (od) => {
      if (built) {
        holder.remove(built.object);
        disposeObject(built.object);
      }
      built = buildCoil(maxAniso, coilParams(od));
      holder.add(built.object);
    };
    show(value);
    owned.push(() => built && disposeObject(built.object));
    dir = new THREE.Vector3(0, 4.4, 2.4).normalize(); // from above, like the coil photo
    fit = COIL_FIT;
    update = show;
  } else if (!hard) {
    /* Soft wall: a 1/2" coil, still, seen low and close at its outer cut end.
       The coil's outer skin is open at the ends, so the end gets a ring face
       (the wall) and a short dark bore just inside it. */
    const built = buildCoil(maxAniso, { ...coilParams(refOD), radial: 128 });
    built.caps.visible = false;
    holder.add(built.object);
    const { curve, tubeRadius: R } = built;
    const end = curve.getPoint(1);
    const out = curve.getTangent(1); // pointing out of the open end
    const along = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), out);

    // Bore: a short dark tube just inside the end, following the curve.
    const boreLen = 0.03; // fraction of the coil's length: several tube diameters
    const boreCurve = new THREE.CatmullRomCurve3(
      Array.from({ length: 25 }, (_, i) => curve.getPointAt(1 - boreLen + (i / 24) * boreLen)),
    );
    // Inside: copper in shadow, matte and dark, fading into the tube.
    const boreMat = new THREE.MeshStandardMaterial({ color: BORE, metalness: 0.9, roughness: 0.6, envMapIntensity: 0.35, side: THREE.BackSide });
    const ringMat = copperMaterial(false, maxAniso, COPPER);
    ringMat.side = THREE.DoubleSide;
    let bore = null;
    let ring = null;
    const show = (wall) => {
      const r = boreRadius(R, wall, refOD);
      if (bore) {
        bore.geometry.dispose();
        ring.geometry.dispose();
      } else {
        bore = new THREE.Mesh(undefined, boreMat);
        ring = new THREE.Mesh(undefined, ringMat);
        ring.position.copy(end);
        ring.quaternion.copy(along);
        built.object.add(bore, ring);
      }
      bore.geometry = new THREE.TubeGeometry(boreCurve, 64, r, 128, false);
      ring.geometry = new THREE.RingGeometry(r, R * 1.001, 128, 1);
    };
    show(value);
    owned.push(() => disposeObject(built.object));

    // Camera: in front of the end, a little outside the coil and above it,
    // so the cut face and the winding behind it both show.
    const outward = new THREE.Vector3(end.x, 0, end.z).normalize();
    dir = out.clone().multiplyScalar(1).addScaledVector(outward, 0.55).add(new THREE.Vector3(0, 0.32, 0)).normalize();
    target = end.clone().addScaledVector(out, -R * 2.2);
    fit = R * 4.2;
    update = show;
  } else {
    /* Hard wall: the viewer's straight tube (print included), still, at the
       viewer's angle, framed on its near open end with the length running
       off to the right. */
    const R = 0.29;
    const built = buildTube(maxAniso, { R, r: boreRadius(R, value, refOD), L: 6.4 });
    built.caps.visible = false;
    holder.add(built.object);
    holder.updateMatrixWorld(true);
    const end = built.tube.localToWorld(new THREE.Vector3(0, built.L / 2, 0));
    const far = built.tube.localToWorld(new THREE.Vector3(0, -built.L / 2, 0));
    owned.push(() => disposeObject(built.object));
    // Between the viewer's camera angle and the tube's own axis, so the open
    // end faces the viewer the way it does after a turn in the viewer.
    const axis = end.clone().sub(far).normalize();
    dir = new THREE.Vector3(0, 1.2, 5).normalize().addScaledVector(axis, 0.75).normalize();
    target = end.clone().lerp(far, 0.1);
    fit = 0.78;
    update = (wall) => built.setInner(boreRadius(R, wall, refOD));
  }

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    place();
  };
  resize();

  // Only the OD coil moves: a slow turn on its axis. The wall views are still.
  const spins = mode === "coilOD" && animate;
  const clock = new THREE.Clock();
  let active = true;
  let frame = 0;
  let dirty = true; // still views redraw only when something changes
  const ro = new ResizeObserver(() => {
    resize();
    dirty = true;
  });
  ro.observe(container);
  const loop = () => {
    if (!active) return;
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
      update(next);
      dirty = true;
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
      owned.forEach((fn) => fn());
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
