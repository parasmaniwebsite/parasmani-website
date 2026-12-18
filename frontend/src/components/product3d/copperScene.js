/**
 * three.js scene for the product 3D viewer. Imported ONLY through a dynamic
 * import() in Copper3DStage.jsx, so three.js lands in its own chunk and is
 * downloaded only after the product hero has loaded (or when the 3D view opens).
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
 * mountCopperScene(container, { model, autoRotate, caps, distanceScale }) -> { setCaps, zoomIn, zoomOut, setActive, dispose }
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
export const COPPER = "#EFB08F";
// The straight (hard drawn) tube reads a touch richer in the photos.
export const COPPER_TUBE = "#F7AC84";
export const BORE = "#3A170B"; // inside of the tube: copper in shadow, very dark
const CAP_YELLOW = "#F4C20D"; // yellow plastic end caps, as on the coil photo
// Where round the coil tube the print band sits (0-1 of the canvas height);
// about 0.13 (near the canvas top) is the face pointing up when the coil lies flat.
const PRINT_V = 0.13;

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

export const copperMaterial = (acrossV, maxAniso, color = COPPER) => {
  const roughnessMap = drawnLinesTexture(acrossV);
  const map = tintFrom(roughnessMap);
  roughnessMap.anisotropy = maxAniso;
  map.anisotropy = maxAniso;
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 1,
    roughness: 0.36, // scaled by the map to roughly 0.13-0.27
    roughnessMap,
    map,
    side: THREE.FrontSide,
  });
};

/* ---------- Dot-matrix print ----------
   Copper tubes are marked with an inkjet dot-matrix line. Letters come from a
   proper 5x7 dot font (only the letters the print needs), and every dot is
   drawn straight onto the target canvas at its final size, so the dots stay
   round and crisp instead of being resampled. */
const PRINT_TEXT = "PARASMANI COPPER TUBES";
const INK = "rgba(39, 39, 39, 0.72)"; // #272727 at 72%, so the print is not too dark
const FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "10001", "11001", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
};
const GLYPH_COLS = 6; // 5 dot columns + 1 gap column

/* Length of `text` in dot columns. */
const textCols = (text) => text.length * GLYPH_COLS - 1;

/* Draws `text` in dots with its top-left at the current origin, running
   along +x, `pitch` pixels between dot centres. */
const drawDotText = (ctx, text, pitch) => {
  ctx.fillStyle = INK;
  [...text].forEach((ch, i) => {
    const glyph = FONT_5X7[ch];
    if (!glyph) return; // space
    glyph.forEach((row, y) => {
      for (let x = 0; x < 5; x += 1) {
        if (row[x] === "1") {
          ctx.beginPath();
          ctx.arc((i * GLYPH_COLS + x + 0.5) * pitch, (y + 0.5) * pitch, pitch * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  });
};

const printMaterial = (canvas, maxAniso) => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    metalness: 0,
    roughness: 0.65,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
};

/* ---------- Yellow plastic end cap ----------
   A push-on cap: a short sleeve over the tube end with a closed, softly
   rounded top. Built along +Y with the tube end at y = 0, the top beyond it. */
const CAP_MATERIAL = () =>
  new THREE.MeshPhysicalMaterial({
    color: CAP_YELLOW,
    roughness: 0.42,
    metalness: 0,
    clearcoat: 0.25,
    clearcoatRoughness: 0.5,
    side: THREE.DoubleSide,
  });

const buildCap = (tubeR) => {
  const Rc = tubeR * 1.08; // sleeve outside
  const d = tubeR * 1.1; // how far the sleeve runs over the tube
  const t = tubeR * 0.32; // top thickness beyond the tube end
  const rr = tubeR * 0.16; // rounded top edge
  const pts = [new THREE.Vector2(tubeR * 1.01, -d), new THREE.Vector2(Rc, -d)];
  // Slight lip at the open edge, like a moulded cap.
  pts.push(new THREE.Vector2(Rc * 1.025, -d + tubeR * 0.06));
  pts.push(new THREE.Vector2(Rc, -d + tubeR * 0.14));
  pts.push(new THREE.Vector2(Rc, t - rr));
  for (let i = 1; i <= 6; i += 1) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Rc - rr + Math.cos(a) * rr, t - rr + Math.sin(a) * rr));
  }
  pts.push(new THREE.Vector2(0, t));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 64), CAP_MATERIAL());
};

/* Points a cap (built along +Y) outward along `dir` from `pos`. */
const placeCap = (cap, pos, dir) => {
  cap.position.copy(pos);
  cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return cap;
};

/* Straight tube: outer skin and end rings from a lathe profile with slightly
   softened cut edges, a dark copper bore, a dot-matrix print line, and caps.
   Lies flat on the ground along X. */
export const buildTube = (maxAniso, { R = 0.29, r = 0.25, L = 6.4, print: withPrint = true } = {}) => {
  // R outer radius, r inner (the viewer's default wall is exaggerated
  // slightly to read on screen), L length.
  const e = 0.006; // edge softening: real cut ends are never razor sharp
  const profile = (ri) => [
    new THREE.Vector2(ri, -L / 2 + e),
    new THREE.Vector2(ri + e, -L / 2),
    new THREE.Vector2(R - e, -L / 2),
    new THREE.Vector2(R, -L / 2 + e),
    new THREE.Vector2(R, L / 2 - e),
    new THREE.Vector2(R - e, L / 2),
    new THREE.Vector2(ri + e, L / 2),
    new THREE.Vector2(ri, L / 2 - e),
  ];
  const outer = new THREE.Mesh(new THREE.LatheGeometry(profile(r), 192), copperMaterial(false, maxAniso, COPPER_TUBE));
  outer.material.side = THREE.DoubleSide;
  // Inside: still copper, but in shadow, so a deep dark copper.
  const bore = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, L - 2 * e, 96, 1, true),
    new THREE.MeshStandardMaterial({ color: BORE, metalness: 1, roughness: 0.5, side: THREE.BackSide }),
  );

  // Print: a thin shell just over the skin. Cylinder UVs run U around and V
  // along the length (canvas top = top of the cylinder), so each print line
  // is drawn turned 90 degrees. Canvas proportions follow the shell so the
  // dots stay round.
  const pxPerUnit = 420;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(2 * Math.PI * R * pxPerUnit);
  canvas.height = Math.round(L * pxPerUnit);
  const ctx = canvas.getContext("2d");
  const pitch = 5;
  const lineLen = textCols(PRINT_TEXT) * pitch;
  // One print line, mid-length. It sits a little way in from the canvas edge
  // so the letters are never split across the texture seam.
  [[0.06, 0.5]].forEach(([round, along]) => {
    ctx.save();
    // Runs down the canvas (toward the cylinder's -Y end, world +X once the
    // tube is laid along X), with the letter tops toward canvas +X.
    ctx.translate(canvas.width * round + 3.5 * pitch, canvas.height * along - lineLen / 2);
    ctx.rotate(Math.PI / 2);
    drawDotText(ctx, PRINT_TEXT, pitch);
    ctx.restore();
  });
  const print = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 1.002, R * 1.002, L * 0.999, 160, 1, true),
    printMaterial(canvas, maxAniso),
  );

  const caps = new THREE.Group();
  caps.add(
    placeCap(buildCap(R), new THREE.Vector3(0, L / 2, 0), new THREE.Vector3(0, 1, 0)),
    placeCap(buildCap(R), new THREE.Vector3(0, -L / 2, 0), new THREE.Vector3(0, -1, 0)),
  );

  const tube = new THREE.Group();
  tube.add(outer, bore, caps);
  if (withPrint) tube.add(print);
  else {
    print.geometry.dispose();
    print.material.map?.dispose();
    print.material.dispose();
  }
  tube.rotation.z = Math.PI / 2;
  // Tilted so both the length and an open end read at first glance.
  const group = new THREE.Group();
  group.add(tube);
  group.rotation.set(0.3, 0.75, -0.1);
  // Reshape the wall in place (spec preview slider): new inner radius.
  const setInner = (ri) => {
    outer.geometry.dispose();
    outer.geometry = new THREE.LatheGeometry(profile(ri), 192);
    bore.scale.set(ri / r, 1, ri / r);
  };
  return { object: group, caps, tube, L, setInner };
};

/* Pancake coil: tube swept along a tight Archimedean spiral lying flat in the
   XZ plane, wound close like the coil photo, with caps on both ends. */
export const buildCoil = (
  maxAniso,
  { turns = 14, r0 = 0.62, pitch = 0.074, tubeRadius = 0.034, radial = 24 } = {},
) => {
  // radial: sides round the tube; close-ups need more to keep the cut round.
  // pitch: radial step per turn, just over the tube diameter.
  const pts = [];
  const steps = turns * 90;
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * turns * Math.PI * 2;
    const rad = r0 + (pitch * t) / (Math.PI * 2);
    pts.push(new THREE.Vector3(Math.cos(t) * rad, 0, Math.sin(t) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const geo = new THREE.TubeGeometry(curve, steps, tubeRadius, radial, false);
  const mesh = new THREE.Mesh(geo, copperMaterial(true, maxAniso));
  mesh.material.side = THREE.DoubleSide;

  // Print: three short shells just over the tube, each following a piece of
  // the spiral and carrying one print. TubeGeometry UVs run U along the path
  // and V around it; the canvas is sized to the piece so dots stay round.
  // Canvas pixels round the tube grow with its radius, so the printed
  // letters stay the same physical size on thicker tubes (as real print does).
  const circPx = Math.max(120, Math.round(160 * (tubeRadius / 0.034)));
  const circ = 2 * Math.PI * tubeRadius;
  const dotPitch = 6.2; // text ~27% of the way round, readable on the thin tube
  const lineLen = textCols(PRINT_TEXT) * dotPitch;
  const pieceLen = (lineLen / circPx) * circ * 1.08; // print length + a little margin
  const total = curve.getLength();
  const prints = [0.45, 0.68, 0.9].map((at) => {
    const canvas = document.createElement("canvas");
    canvas.height = circPx;
    canvas.width = Math.round(lineLen * 1.08);
    const ctx = canvas.getContext("2d");
    ctx.translate(lineLen * 0.04, circPx * PRINT_V - 3.5 * dotPitch);
    drawDotText(ctx, PRINT_TEXT, dotPitch);
    // Points along this piece of the spiral, by arc length.
    const u0 = at - pieceLen / total / 2;
    const piecePts = [];
    for (let i = 0; i <= 24; i += 1) {
      piecePts.push(curve.getPointAt(u0 + (i / 24) * (pieceLen / total)));
    }
    const piece = new THREE.CatmullRomCurve3(piecePts);
    return new THREE.Mesh(
      new THREE.TubeGeometry(piece, 48, tubeRadius * 1.004, radial, false),
      printMaterial(canvas, maxAniso),
    );
  });

  const caps = new THREE.Group();
  caps.add(
    placeCap(buildCap(tubeRadius), curve.getPoint(0), curve.getTangent(0).negate()),
    placeCap(buildCap(tubeRadius), curve.getPoint(1), curve.getTangent(1)),
  );

  const group = new THREE.Group();
  group.add(mesh, ...prints, caps);
  return { object: group, caps, curve, tubeRadius };
};

/* ---------- Finish presets (experimental) ----------
   Optional overrides for side-by-side finish tests. With no `finish`
   option the scene is exactly the approved baseline.
   finish: { color, roughness, envIntensity, studio }
   studio adds long softbox strips and soft dark flags to the RoomEnvironment
   (which stays the base), for long highlights and deeper bands along the
   tube. The flags are mid-dark, never black, and the page background is
   untouched (the canvas stays transparent). */
const studioRoom = () => {
  const room = new RoomEnvironment();
  const add = (w, h, pos, k) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.96, 0.92).multiplyScalar(k), side: THREE.DoubleSide }),
    );
    mesh.position.set(...pos);
    mesh.lookAt(0, pos[1] * 0.3, 0);
    room.add(mesh);
  };
  // Long bright strips running across the room: on a cylinder these make
  // long highlights down its length.
  add(18, 0.9, [0, 9, 3.5], 9);
  add(18, 0.6, [0, 6, -6], 5);
  // Mid-dark flags between them for the deep reddish-brown bands.
  add(18, 2.2, [0, 8, -1.5], 0.06);
  add(18, 2.5, [0, -2, 7], 0.12);
  return room;
};
/* Named finishes. The viewer uses TUBE / COIL by default; pass
   `finish: FINISHES.approved` (null) to get the original approved look back. */
export const FINISHES = {
  approved: null, // "A": base material and plain RoomEnvironment at 1.5
  tube: { color: "#B87350", roughness: 0.25, studio: true, envIntensity: 1.9 }, // "C"
  coil: { color: "#C47A5B", roughness: 0.25 }, // "B", nudged redder from #C9825D
};
const applyFinish = (object, { color, roughness } = {}) => {
  object.traverse((o) => {
    const m = o.material;
    if (!o.isMesh || !m || !m.roughnessMap || m.metalness !== 1) return;
    if (color) m.color.set(color);
    if (roughness != null) m.roughness = roughness;
  });
};

export function mountCopperScene(
  container,
  { model = "tube", autoRotate = true, caps = true, distanceScale = 1, finish: finishOpt } = {},
) {
  const finish = finishOpt === undefined ? FINISHES[model === "coil" ? "coil" : "tube"] : finishOpt;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  // Render at no less than 1.5x, even on 1x screens: the box is small, and the
  // extra resolution keeps thin highlights and the print dots crisp.
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio)));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(finish?.studio ? studioRoom() : new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  // Brighter reflections to match the light, airy studio look of the photos.
  scene.environmentIntensity = finish?.envIntensity ?? 1.5;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  // Slightly above, like a product photo on a table; higher for the flat coil.
  if (model === "coil") camera.position.set(0, 3.2, 4.2);
  else camera.position.set(0, 1.2, 5);

  const built = model === "coil" ? buildCoil(maxAniso) : buildTube(maxAniso);
  const object = built.object;
  built.caps.visible = caps;
  if (finish) applyFinish(built.object, finish);
  scene.add(object);
  object.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });

  // Floor shadow: off for both. The coil turns freely in every direction
  // (see below), so a fixed floor would cut through it.
  const hasFloor = false;
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShadowMaterial({ opacity: 0.16 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = box.min.y - 0.001;
  floor.scale.setScalar(Math.max(size.x, size.z) * 3);
  floor.receiveShadow = true;
  floor.visible = hasFloor;
  scene.add(floor);
  const sun = new THREE.DirectionalLight(0xffffff, 0.5);
  sun.position.set(0.6, 8, 1.2);
  sun.castShadow = hasFloor;
  sun.visible = model === "coil"; // a little top light on the coil
  sun.shadow.mapSize.set(2048, 2048);
  const half = Math.max(size.x, size.z) * 0.7;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 20 });
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 1.1;
  controls.maxDistance = 30; // phones fit the long tube from well back
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 1.2;
  // Rotate only: wheel or pinch zoom would hijack page scrolling over the canvas.
  controls.enableZoom = false;
  // Stop auto-rotate for good once the visitor takes over.
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
  });

  /* Coil: a pancake coil is round, so orbiting around it sideways looks like
     nothing moves, and the orbit's up/down tilt stops at the poles. Instead
     the coil itself turns: drag rotates it about the screen's axes with no
     limit, and keeps a little momentum. Until touched it stands tilted
     towards the viewer and turns on a vertical turntable, so its face shows
     the whole way round and it never goes edge-on. */
  const freeSpin = model === "coil";
  let spin = autoRotate && freeSpin;
  const vel = { x: 0, y: 0 };
  const AUTO_AXIS = new THREE.Vector3(0, 1, 0);
  // Tilt kept under the camera's own 37 degree angle, so the far side of the
  // turn still shows the face rather than the edge.
  if (freeSpin) object.rotation.x = 0.3;
  const qStep = new THREE.Quaternion();
  const AXIS_X = new THREE.Vector3(1, 0, 0);
  const AXIS_Y = new THREE.Vector3(0, 1, 0);
  const turn = (dx, dy) => {
    // Screen axes in world space, so a drag turns the coil the way the
    // pointer moves whatever the camera angle.
    const right = AXIS_X.clone().applyQuaternion(camera.quaternion);
    const up = AXIS_Y.clone().applyQuaternion(camera.quaternion);
    object.quaternion.premultiply(qStep.setFromAxisAngle(up, dx));
    object.quaternion.premultiply(qStep.setFromAxisAngle(right, dy));
  };
  let dragging = null;
  const onDown = (e) => {
    dragging = { x: e.clientX, y: e.clientY, id: e.pointerId };
    renderer.domElement.setPointerCapture(e.pointerId);
    spin = false;
    vel.x = 0;
    vel.y = 0;
  };
  const onMove = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const k = 0.008;
    vel.x = (e.clientX - dragging.x) * k;
    vel.y = (e.clientY - dragging.y) * k;
    turn(vel.x, vel.y);
    dragging.x = e.clientX;
    dragging.y = e.clientY;
  };
  const onUp = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    dragging = null;
  };
  if (freeSpin) {
    controls.enableRotate = false;
    controls.autoRotate = false;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointercancel", onUp);
  }
  const stepSpin = () => {
    if (!freeSpin) return;
    if (spin) {
      object.quaternion.premultiply(qStep.setFromAxisAngle(AUTO_AXIS, 0.006));
    } else if (!dragging && (Math.abs(vel.x) > 1e-4 || Math.abs(vel.y) > 1e-4)) {
      turn(vel.x, vel.y); // momentum after release
      vel.x *= 0.92;
      vel.y *= 0.92;
    }
  };

  // Base distance frames the model in a landscape box. In a narrow (phone)
  // box, back off in proportion so the model's width still fits.
  const BASE_DISTANCE = (model === "coil" ? 4.9 : 6.6) * distanceScale;
  // How far to back off on narrow (portrait) boxes; the long tube needs more.
  const NARROW_FIT = model === "coil" ? 1.2 : 1.75;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.setLength(BASE_DISTANCE * Math.max(1, NARROW_FIT / camera.aspect));
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  let active = true;
  let frame = 0;
  const loop = () => {
    if (!active) return;
    controls.update();
    stepSpin();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  };
  loop();

  // Zoom by buttons (wheel and pinch stay off so the page still scrolls).
  const zoomBy = (factor) => {
    const len = THREE.MathUtils.clamp(
      camera.position.length() * factor,
      controls.minDistance,
      controls.maxDistance,
    );
    camera.position.setLength(len);
    controls.autoRotate = false;
    spin = false;
  };

  return {
    setCaps(on) {
      built.caps.visible = on;
    },
    zoomIn: () => zoomBy(0.75),
    zoomOut: () => zoomBy(1 / 0.75),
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
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointercancel", onUp);
      object.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.roughnessMap?.dispose();
          o.material.dispose();
        }
      });
      floor.geometry.dispose();
      floor.material.dispose();
      sun.shadow.map?.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
