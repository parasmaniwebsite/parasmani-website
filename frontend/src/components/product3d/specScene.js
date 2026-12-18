/**
 * Small three.js scenes for the "Scale Preview" panels on the product pages.
 * Imported only through a dynamic import() in SpecPreview3D.jsx, and shares
 * three.js and the copper materials with the product 3D viewer.
 *
 *  - "coilOD": a pancake coil whose tube gets thicker with the chosen outer
 *    diameter. The coil keeps its overall size, so a thicker tube means fewer
 *    turns, as on real coils.
 *  - "wall": the cut end of a tube, seen at an angle, whose copper wall gets
 *    thicker (and bore smaller) with the chosen wall thickness, in true
 *    proportion to a reference outer diameter.
 *
 * mountSpecScene(container, { mode, value, refOD, hard, animate })
 *   (hard: straight-tube copper tone instead of the softer coil tone)
 *   -> { update(value), setActive(on), dispose() }
 * No controls: the panel is a preview driven by the slider, so the canvas
 * never captures scrolling or dragging.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BORE, COPPER, COPPER_TUBE, buildCoil, copperMaterial } from "./copperScene.js";

/* ---------- Coil OD ----------
   Tube radius follows the OD across the coil sizes (4.76 to 22.23 mm),
   exaggerated at the thin end so the smallest tube still reads. */
const OD_MIN = 4.76;
const OD_MAX = 22.23;
const COIL_R0 = 0.62; // inner radius of the coil
const COIL_OUTER = 1.66; // outer radius, kept the same at every size
const coilParams = (od) => {
  const k = THREE.MathUtils.clamp((od - OD_MIN) / (OD_MAX - OD_MIN), 0, 1);
  const tubeRadius = 0.02 + k * 0.058;
  const pitch = tubeRadius * 2.18; // turns sit just clear of each other
  const turns = Math.max(5, Math.round((COIL_OUTER - COIL_R0) / pitch));
  return { tubeRadius, pitch, turns, r0: COIL_R0 };
};

/* ---------- Wall ----------
   A short tube on its side, open end toward the viewer. R is fixed; the bore
   radius is R * (1 - wall / (refOD / 2)), so the wall is to scale for a tube
   of the reference OD. */
const SEG_R = 0.62;
const SEG_L = 2.4;
const wallInner = (wall, refOD) => SEG_R * Math.max(0.2, 1 - wall / (refOD / 2));

const segmentGeometry = (r) => {
  const R = SEG_R;
  const L = SEG_L;
  const e = 0.006; // softened cut edges
  const pts = [
    new THREE.Vector2(r, -L / 2 + e),
    new THREE.Vector2(r + e, -L / 2),
    new THREE.Vector2(R - e, -L / 2),
    new THREE.Vector2(R, -L / 2 + e),
    new THREE.Vector2(R, L / 2 - e),
    new THREE.Vector2(R - e, L / 2),
    new THREE.Vector2(r + e, L / 2),
    new THREE.Vector2(r, L / 2 - e),
  ];
  return new THREE.LatheGeometry(pts, 192);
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
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 1.5;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const holder = new THREE.Group(); // turned by the idle animation
  scene.add(holder);

  let fitRadius = 1;
  let built = null; // current model, rebuilt or reshaped on update()

  const disposeObject = (obj) => {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.roughnessMap?.dispose();
      o.material.dispose();
    });
  };

  // Coil: rebuilt per size (eight discrete steps, cheap enough).
  const showCoil = (od) => {
    if (built) {
      holder.remove(built.object);
      disposeObject(built.object);
    }
    built = buildCoil(maxAniso, coilParams(od));
    built.caps.visible = true;
    holder.add(built.object);
  };

  // Wall: one tube whose lathe profile and bore are reshaped per value.
  let outer = null;
  let bore = null;
  const showWall = (wall) => {
    const r = wallInner(wall, refOD);
    if (!outer) {
      outer = new THREE.Mesh(segmentGeometry(r), copperMaterial(false, maxAniso, hard ? COPPER_TUBE : COPPER));
      outer.material.side = THREE.DoubleSide;
      bore = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, SEG_L - 0.012, 128, 1, true),
        new THREE.MeshStandardMaterial({ color: BORE, metalness: 1, roughness: 0.5, side: THREE.BackSide }),
      );
      const tube = new THREE.Group();
      tube.add(outer, bore);
      // Lying along the view direction, open end toward the camera, tilted
      // so the end face and some length both show.
      tube.rotation.x = Math.PI / 2;
      const group = new THREE.Group();
      group.add(tube);
      group.rotation.set(0.32, -0.62, 0);
      built = { object: group };
      holder.add(group);
    } else {
      outer.geometry.dispose();
      outer.geometry = segmentGeometry(r);
    }
    bore.scale.set(r, 1, r);
  };

  if (mode === "coilOD") {
    camera.position.set(0, 4.4, 2.4); // from above, like the coil photo
    fitRadius = COIL_OUTER + 0.1;
    showCoil(value);
  } else {
    camera.position.set(0, 0, 5);
    fitRadius = 1.45;
    showWall(value);
  }
  camera.lookAt(0, 0, 0);

  // Keep the model's bounding sphere inside the frame at any aspect.
  const dir = camera.position.clone().normalize();
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    const dist = (fitRadius / Math.sin(Math.min(vHalf, hHalf))) * 1.02;
    camera.position.copy(dir).multiplyScalar(dist);
    camera.lookAt(0, 0, 0);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // Idle motion: the coil turns slowly on its axis (the print and ends move
  // past); the tube sways a little so the light runs over the cut face.
  const clock = new THREE.Clock();
  let active = true;
  let frame = 0;
  const loop = () => {
    if (!active) return;
    const t = clock.getElapsedTime();
    if (animate) {
      if (mode === "coilOD") holder.rotation.y = t * 0.12;
      else holder.rotation.y = Math.sin(t * 0.45) * 0.22;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  };
  loop();

  return {
    update(next) {
      if (mode === "coilOD") showCoil(next);
      else showWall(next);
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) {
        clock.start();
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
      if (built) disposeObject(built.object);
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
