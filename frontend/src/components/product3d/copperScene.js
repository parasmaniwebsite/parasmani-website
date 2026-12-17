/**
 * three.js scene for the product 3D viewer. Imported ONLY through a dynamic
 * import() in ProductViewer3D.jsx, so three.js lands in its own chunk and is
 * downloaded only when a visitor scrolls to the viewer on a product page.
 *
 * Models are built in code, no model files:
 *  - "tube": a straight tube, a hollow lathe profile so the wall and bore show
 *    at the cut ends.
 *  - "coil": a pancake coil, a tube swept along a flat spiral.
 *
 * Copper is a metallic material in the colour of the product photos, with
 * faint lengthwise drawing lines, lit by three's RoomEnvironment so it
 * reflects like metal without loading an HDR image.
 *
 * mountCopperScene(container, { model, autoRotate }) -> { setActive, dispose }
 * setActive(false) stops rendering while the viewer is off screen.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* Copper colour sampled from the product photos (sct-hero-image.webp and
   pancake/heroImg.webp): highlights around rgb(240,180,150), mid tones around
   rgb(200,130,100). For a metal the base colour is what its reflections are
   tinted with, so it is set near the highlight value; the scene's tone
   mapping is Neutral, which keeps that hue instead of pushing it orange. */
const COPPER = "#EFB08F";
const BORE = "#1C0A05"; // the dark inside of the tube, as in the photo
const CAP_YELLOW = "#F2C200"; // plastic end caps on the coil photo

/* Fine lengthwise drawing lines: a 1-pixel-wide strip of soft noise, used as
   a roughness map and a very light colour map so the metal is not perfectly
   uniform. `acrossV` picks which texture axis runs around the tube: LatheGeometry
   puts the circumference on U, TubeGeometry puts it on V. */
const drawnLinesTexture = (acrossV) => {
  const n = 512;
  const canvas = document.createElement("canvas");
  canvas.width = acrossV ? 1 : n;
  canvas.height = acrossV ? n : 1;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(canvas.width, canvas.height);
  let v = 0.5;
  for (let i = 0; i < n; i += 1) {
    // Random walk plus fine jitter: wide soft bands with thin scratches.
    v += (Math.random() - 0.5) * 0.08;
    v = Math.min(0.75, Math.max(0.35, v));
    const fine = (Math.random() - 0.5) * 0.18;
    const g = Math.round(255 * Math.min(1, Math.max(0, v + fine)));
    img.data[i * 4] = g;
    img.data[i * 4 + 1] = g;
    img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
};

/* Colour map: near-white with the same lines at low contrast, so it only
   shades the copper by a few percent. */
const tintFrom = (roughTex) => {
  const src = roughTex.image;
  const canvas = document.createElement("canvas");
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 0.12;
  ctx.drawImage(src, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
};

const copperMaterial = (acrossV) => {
  const roughnessMap = drawnLinesTexture(acrossV);
  return new THREE.MeshStandardMaterial({
    color: COPPER,
    metalness: 1,
    roughness: 0.36, // scaled by the map to roughly 0.13-0.27
    roughnessMap,
    map: tintFrom(roughnessMap),
    side: THREE.FrontSide,
  });
};

/* Straight tube: outer skin and end rings from a lathe profile, bore as a
   separate dark open cylinder, laid along X. */
const buildTube = () => {
  const R = 0.42; // outer radius
  const r = 0.36; // inner radius (wall exaggerated slightly to read on screen)
  const L = 4.6;
  const outerPts = [
    new THREE.Vector2(r, -L / 2),
    new THREE.Vector2(R, -L / 2),
    new THREE.Vector2(R, L / 2),
    new THREE.Vector2(r, L / 2),
  ];
  const outer = new THREE.Mesh(new THREE.LatheGeometry(outerPts, 128), copperMaterial(false));
  outer.material.side = THREE.DoubleSide;
  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, L, 96, 1, true),
    new THREE.MeshStandardMaterial({ color: BORE, metalness: 0.3, roughness: 0.8, side: THREE.BackSide }),
  );
  const tube = new THREE.Group();
  tube.add(outer, bore);
  tube.rotation.z = Math.PI / 2;
  // Tilt so both the length and an open end read at first glance.
  const group = new THREE.Group();
  group.add(tube);
  group.rotation.set(0.3, 0.75, -0.1);
  return group;
};

/* Yellow plastic cap on a tube end, pointing along `dir`. */
const buildCap = (pos, dir, radius) => {
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.18, radius * 1.18, radius * 2.6, 24),
    new THREE.MeshStandardMaterial({ color: CAP_YELLOW, roughness: 0.55, metalness: 0 }),
  );
  cap.position.copy(pos);
  cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return cap;
};

/* Pancake coil: tube swept along a tight Archimedean spiral in the XZ plane,
   wound close like the coil photo, with yellow caps on both ends. */
const buildCoil = () => {
  const turns = 14;
  const r0 = 0.62;
  const pitch = 0.074; // radial step per turn, just over the tube diameter
  const tubeRadius = 0.034;
  const pts = [];
  const steps = turns * 72;
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * turns * Math.PI * 2;
    const rad = r0 + (pitch * t) / (Math.PI * 2);
    pts.push(new THREE.Vector3(Math.cos(t) * rad, 0, Math.sin(t) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const geo = new THREE.TubeGeometry(curve, steps, tubeRadius, 18, false);
  const mesh = new THREE.Mesh(geo, copperMaterial(true));
  mesh.material.side = THREE.DoubleSide;
  const group = new THREE.Group();
  group.add(
    mesh,
    buildCap(curve.getPoint(0), curve.getTangent(0).negate(), tubeRadius),
    buildCap(curve.getPoint(1), curve.getTangent(1), tubeRadius),
  );
  group.rotation.set(0.55, 0, 0);
  return group;
};

export function mountCopperScene(container, { model = "tube", autoRotate = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  // Brighter reflections to match the light, airy studio look of the photos.
  scene.environmentIntensity = 1.5;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 1.2, 5);

  const object = model === "coil" ? buildCoil() : buildTube();
  scene.add(object);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 2.5;
  controls.maxDistance = 9;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 1.2;
  // Rotate only: wheel or pinch zoom would hijack page scrolling over the canvas.
  controls.enableZoom = false;
  // Stop auto-rotate for good once the visitor takes over.
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
  });

  // Base distance frames the model in a landscape box. In a narrow (phone)
  // box, back off in proportion so the model's width still fits.
  const BASE_DISTANCE = model === "coil" ? 5.9 : 5.8;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.setLength(BASE_DISTANCE * Math.max(1, 1.2 / camera.aspect));
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  let active = true;
  let frame = 0;
  const loop = () => {
    if (!active) return;
    controls.update();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  };
  loop();

  return {
    setActive(next) {
      if (next === active) return;
      active = next;
      if (active) loop();
      else cancelAnimationFrame(frame);
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      object.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.roughnessMap?.dispose();
          o.material.dispose();
        }
      });
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
