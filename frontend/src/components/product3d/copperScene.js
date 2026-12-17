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
 * Copper is a metallic physical material lit by three's RoomEnvironment, so it
 * reflects like metal without loading an HDR image.
 *
 * mountCopperScene(container, { model, autoRotate }) -> { setActive, dispose }
 * setActive(false) stops rendering while the viewer is off screen.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Polished copper. Colour in linear space, close to measured copper albedo.
const copperMaterial = () =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0.8, 0.36, 0.17),
    metalness: 1,
    roughness: 0.3,
    clearcoat: 0.3,
    clearcoatRoughness: 0.2,
    side: THREE.DoubleSide,
  });

/* Straight tube: rectangle profile (outer radius, inner radius, length)
   spun around the Y axis, then laid along X. */
const buildTube = () => {
  const R = 0.42; // outer radius
  const r = 0.36; // inner radius (wall exaggerated slightly to read on screen)
  const L = 3.6;
  const pts = [
    new THREE.Vector2(r, -L / 2),
    new THREE.Vector2(R, -L / 2),
    new THREE.Vector2(R, L / 2),
    new THREE.Vector2(r, L / 2),
    new THREE.Vector2(r, -L / 2),
  ];
  const geo = new THREE.LatheGeometry(pts, 96);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, copperMaterial());
  mesh.rotation.z = Math.PI / 2;
  // Tilt so both the length and an open end read at first glance.
  const group = new THREE.Group();
  group.add(mesh);
  group.rotation.set(0.35, -0.6, 0.15);
  return group;
};

/* Pancake coil: tube swept along an Archimedean spiral in the XZ plane. */
const buildCoil = () => {
  const turns = 9;
  const r0 = 0.45;
  const pitch = 0.105; // radial gap per turn (> tube diameter)
  const tubeRadius = 0.045;
  const pts = [];
  const steps = turns * 64;
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * turns * Math.PI * 2;
    const rad = r0 + (pitch * t) / (Math.PI * 2);
    pts.push(new THREE.Vector3(Math.cos(t) * rad, 0, Math.sin(t) * rad));
  }
  // Short straight lead-out from the outer end, as on a real coil.
  const last = pts[pts.length - 1];
  pts.push(new THREE.Vector3(last.x + 0.35, 0, last.z + 0.02));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const geo = new THREE.TubeGeometry(curve, steps + 40, tubeRadius, 20, false);
  const mesh = new THREE.Mesh(geo, copperMaterial());
  const group = new THREE.Group();
  group.add(mesh);
  group.rotation.set(0.55, 0, 0);
  return group;
};

export function mountCopperScene(container, { model = "tube", autoRotate = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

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
  const BASE_DISTANCE = 5;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.setLength(BASE_DISTANCE * Math.max(1, 1.5 / camera.aspect));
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
