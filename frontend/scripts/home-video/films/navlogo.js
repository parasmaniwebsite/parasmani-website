/**
 * The menu bar logo: logo -> a marked, capped tube turns from end-on to level
 * -> it winds into a coil -> fittings -> the PT mark -> logo again, for ever.
 *
 * The products are the site's own 3D models, as they are: the tube with its
 * flat yellow caps and its marking, the coil with its small PU caps, and the
 * fittings. Only two things are changed for a picture shown 128 x 48 px: the
 * marking is larger, and the coil has fewer turns. Nothing moves while a thing
 * is meant to be read, which also keeps the file small. ../logo-moving.py turns it into the WebP.
 */
import * as THREE from "three";
import { FINISHES, applyFinish, drawPrintLine, finishEnvironment, printCols } from "../../../src/components/product3d/copperScene.js";
import { REST, buildFitting, centred, fittingMats } from "../../../src/components/product3d/fittingsScene.js";
import markUrl from "../../../src/assets/favicon.webp";
import logoUrl from "../logo-wide.png";
import { averaged, buildMark, buildWindingTube, fade, inOut, seg, setCoil } from "./glide.js";

const { lerp } = THREE.MathUtils;
export const flat = true;

/* ---------- Timeline (seconds) ---------- */
export const LEAVE = [0, 0.35]; // the logo clears
const TURN = [0.15, 1.05]; // the tube turns level
const WIND = [2.15, 3.45]; // held till here, so the marking can be read
const CLOSE = [3.95, 4.5];
const OPEN = [4.1, 4.75];
const GATHER = [5.75, 6.25];
const MARK = [5.85, 6.45];
const SLIDE = [6.5, 7.0]; // the mark goes to its place in the logo
const WORD = [6.75, 7.2]; // and the name joins it
export const DURATION = 7.2;
/* When nothing moves: the maker keeps one frame for each of these. */
export const HOLDS = [[1.05, 2.15], [3.45, 3.95], [4.75, 5.75]];

/* The logo file, and where its parts lie in it (px). The frame's own height
   is 1 here, its middle 0. */
const FILE = { w: 1819, h: 636, split: 497 };
const PX = 361 / 1560 / 144; // as large as the logo has always been in the bar
const MARK_BOX = { x: 297, y: 319, h: 382 };

export async function makeFilm(width, height, samples = 16) {
  const load = async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  };
  const [mark2d, logo] = await Promise.all([load(markUrl), load(logoUrl)]);

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene();
  const finish = FINISHES.hard;
  scene.environment = finishEnvironment(renderer, finish);
  scene.environmentIntensity = finish.envIntensity;
  const camera = new THREE.PerspectiveCamera(8, width / height, 0.1, 50); // a long lens: the letters do not lean
  camera.position.z = 0.5 / Math.tan(Math.PI / 45); // the frame is 1 high at z = 0
  camera.updateMatrixWorld();
  const wide = width / height;

  /* Tube and coil */
  setCoil({ turns: 10, R: 0.15, r0: 1.96 });
  const tube = buildWindingTube(aniso, { cols: printCols(), draw: drawPrintLine, height: 0.22 });
  scene.add(tube.group);

  /* Fittings, side by side */
  const row = new THREE.Group();
  scene.add(row);
  const mats = fittingMats(aniso);
  let x = 0;
  const fits = ["elbow90", "coupling", "tee", "reducer", "ubend"].map((type) => {
    const body = buildFitting(type, mats, aniso).group;
    body.rotation.z = REST[type];
    const turned = new THREE.Group();
    turned.add(body);
    turned.rotation.set(0.16, -0.12, 0);
    if (type === "ubend") turned.scale.setScalar(0.72); // else it is twice the others
    const { wrap } = centred(turned);
    const slot = new THREE.Group();
    slot.add(wrap);
    row.add(slot);
    row.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(slot).getSize(new THREE.Vector3());
    const at = x + size.x / 2;
    x += size.x + 0.35;
    return { slot, at, h: size.y };
  });
  const span = x - 0.35;
  const rowScale = Math.min((wide * 0.62) / span, 0.5 / Math.max(...fits.map((f) => f.h)));

  /* The mark */
  const mark = buildMark(mark2d, aniso);
  scene.add(mark.group);
  applyFinish(scene, finish);
  tube.skin.material.envMap = scene.environment;
  [mark.ring, mark.inside].forEach(({ material }) => {
    material.envMap = scene.environment;
    material.envMapIntensity = finish.envIntensity;
    material.envMapRotation.x = -0.6;
  });
  const home = { x: (MARK_BOX.x - FILE.w / 2) * PX, y: (FILE.h / 2 - MARK_BOX.y) * PX, size: MARK_BOX.h * PX };

  const pose = (t) => {
    tube.group.visible = t < CLOSE[1] && t > TURN[0];
    if (tube.group.visible) {
      const k = inOut(seg(t, ...WIND));
      const shut = inOut(seg(t, ...CLOSE));
      const turn = 1 - inOut(seg(t, ...TURN));
      const reach = Math.exp(lerp(Math.log(wide * 0.3), Math.log(0.4), inOut(seg(k, 0, 0.3))));
      tube.set(k, 0, inOut(seg(t, TURN[0], TURN[0] + 0.25)) * (1 - inOut(seg(shut, 0.6, 1))));
      tube.group.rotation.set(-shut * 1.45, turn * 1.25, -inOut(seg(t, WIND[0], CLOSE[0])) * 2.6, "XYZ");
      tube.group.position.set(0, 0, 0);
      tube.group.scale.setScalar((reach / tube.reach(k)) * lerp(1, 0.55, Math.max(turn, shut)));
    }
    row.visible = t > OPEN[0] && t < GATHER[1];
    if (row.visible) {
      const open = seg(t, ...OPEN);
      const gone = seg(t, ...GATHER);
      fits.forEach((f, i) => {
        const e = inOut(seg(open * 1.2 - i * 0.05, 0, 1)) * (1 - inOut(gone));
        f.slot.visible = e > 0.01;
        f.slot.position.set((f.at - span / 2) * rowScale * e, 0, 0);
        f.slot.scale.setScalar(Math.max(0.001, rowScale * e));
        f.slot.rotation.y = (1 - e) * (gone ? -1.4 : 1.4);
      });
    }
    mark.group.visible = t > MARK[0] && t < WORD[1];
    if (mark.group.visible) {
      const up = inOut(seg(t, ...MARK));
      const go = inOut(seg(t, ...SLIDE));
      mark.group.scale.setScalar(lerp(0.76, home.size, go) * lerp(0.5, 1, up));
      mark.group.position.set(home.x * go, home.y * go, 0);
      mark.group.rotation.set((1 - up) * 1.45, 0, 0);
      fade(mark.group, inOut(seg(up, 0, 0.2)) * (1 - inOut(seg(t, SLIDE[1] - 0.1, SLIDE[1] + 0.1))));
    }
  };

  /* The flat logo is laid over the 3D picture, in its exact colours. */
  const draw3d = averaged({ renderer, scene, camera, pose, width, height, samples });
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  g.imageSmoothingQuality = "high";
  const s = PX * height;
  const part = (from, to, shown) => {
    if (shown <= 0) return;
    g.globalAlpha = shown;
    g.drawImage(logo, from, 0, to - from, FILE.h, width / 2 + (from - FILE.w / 2) * s, height / 2 - (FILE.h / 2) * s, (to - from) * s, FILE.h * s);
    g.globalAlpha = 1;
  };
  const render = (t, dt) => {
    draw3d(t, dt);
    g.drawImage(renderer.domElement, 0, 0);
    const left = 1 - inOut(seg(t, ...LEAVE));
    part(0, FILE.split, Math.max(left, inOut(seg(t, SLIDE[1] - 0.2, SLIDE[1] + 0.05))));
    part(FILE.split, FILE.w, Math.max(left, inOut(seg(t, ...WORD))));
  };
  return { canvas, render };
}
