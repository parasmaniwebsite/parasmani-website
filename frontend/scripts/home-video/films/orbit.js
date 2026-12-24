/**
 * Film "Orbit": the whole range at once, in depth.
 *
 *   a coil lies flat and turns like a record while four fittings circle its
 *   rim, each sweeping close past the camera in turn; the camera rises from
 *   low to high over them -> the fittings slide in under the coil, which fills
 *   the frame -> it tips over the top, and its other side is the logo
 */
import * as THREE from "three";
import { REST, buildFitting, centred, fittingMats } from "../../../src/components/product3d/fittingsScene.js";
import { TAU, buildSweptTube, inOut, lerp, seg, solidInk, track, winding } from "../studio.js";

export const DURATION = 8;

const CLOSE = [4.55, 5.6]; // the fittings slide in, the camera comes up to the coil
const FLIP = [5.95, 7.05];
const FLAT = [6.85, 7.3]; // copper turns into the printed logo

/* In the order they stand round the ring. turn: how each is held to the
   camera, so its name and an open end show. size: across, in coil units. */
const FITTINGS = [
  { type: "elbow90", turn: [0.22, -0.16, 0], size: 5.0 },
  { type: "coupling", turn: [0.3, 0, 0], size: 4.6 },
  { type: "tee", turn: [0.22, 0.14, 0], size: 6.2 },
  { type: "ubend", turn: [0.22, 0.14, 0], size: 5.4 },
];

export function makeFilm({ tall, maxAniso, stage, film, front, light, eye, logo, logoW, run }) {
  const room = stage();
  const RING = tall ? 8 : 9.6;
  const COIL = tall ? 0.76 : 0.88;

  const flat = winding(1, { len: 20 });
  const coil = buildSweptTube(maxAniso, { prints: [0.06, 0.17, 0.28, 0.39, 0.5, 0.61, 0.72, 0.83, 0.94] });
  coil.set(flat, { letters: 0.29 });
  const middle = new THREE.Box3().setFromPoints(coil.points(flat, 2000)).getCenter(new THREE.Vector3());
  coil.group.position.copy(middle).negate();
  const wheel = new THREE.Group();
  wheel.add(coil.group);
  const table = new THREE.Group(); // laid flat, face up
  table.add(wheel);
  table.rotation.x = -Math.PI / 2;
  table.scale.setScalar(COIL);
  room.add(table);

  const mats = fittingMats(maxAniso);
  const fits = FITTINGS.map((f) => {
    const body = buildFitting(f.type, mats, maxAniso).group;
    body.rotation.z = REST[f.type];
    const turned = new THREE.Group();
    turned.add(body);
    body.traverse((o) => o.isMesh && o.material.isMeshBasicMaterial && solidInk(o.material));
    const { wrap, size } = centred(turned);
    const slot = new THREE.Group();
    slot.add(wrap);
    room.add(slot);
    return { ...f, slot, scale: f.size / Math.max(size.x, size.y) };
  });

  const logoStage = stage();
  logoStage.add(logo.group);
  logo.group.scale.setScalar(logoW);

  // Where the ring has got to, in turns, and how far the camera looks down.
  const orbit = track([[0, 0.11], [1, 0.2], [2.6, 0.46], [4.3, 0.8], [5.5, 1.0], [7, 1.12]]);
  const look = track([
    [0, -0.12, tall ? -0.72 : -0.36, 0],
    [1.8, 0.02, tall ? -0.6 : -0.33, 0],
    [4.2, 0.08, tall ? -0.92 : -0.52, 0],
    [5.6, 0, -Math.PI / 2, 0],
    [6, 0, -Math.PI / 2, 0],
  ]);

  // What the camera holds in the frame: all the ring sweeps through, then the
  // coil alone.
  const REACH = 3;
  const EDGE = 6.25 * COIL;
  const circle = Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.sin((i / 64) * TAU), 0, Math.cos((i / 64) * TAU)));
  const UNDER = 4.7 * COIL; // the middle of the coil's band, which hides them

  const hold = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pose = (t) => {
    // Lit from behind while the coil lies flat, from above once it faces us.
    light(lerp(-2.4, -1.05, inOut(seg(t, 0.5, 5.6))), 0);
    const flip = inOut(seg(t, ...FLIP)) * Math.PI;

    room.visible = flip < Math.PI / 2;
    if (room.visible) {
      const close = inOut(seg(t, ...CLOSE));
      const rim = circle.map((p) => p.clone().multiplyScalar(lerp(RING, EDGE - 0.3, close)));
      film(room, rim, lerp(REACH, 0.3, close), look(t), 0.95, 1 + 0.75 * Math.sin(flip) ** 1.5);
      const turns = orbit(t)[0];
      const tuck = inOut(seg(t, CLOSE[0], CLOSE[1] - 0.15));
      fits.forEach((f, i) => {
        const a = (turns + i / fits.length) * TAU;
        const r = lerp(RING, UNDER, tuck);
        f.slot.visible = tuck < 1;
        f.slot.position.set(Math.sin(a) * r, -3 * inOut(seg(tuck, 0, 0.5)), Math.cos(a) * r);
        f.slot.scale.setScalar(f.scale * lerp(1, 0.28, tuck));
        // Turned to face us all the way round, so its name stays in view.
        e.set(f.turn[0], f.turn[1] - Math.sin(a) * 0.34, 0);
        f.slot.quaternion.copy(eye.quaternion).multiply(hold.setFromEuler(e));
      });
      wheel.rotation.z = turns * TAU * 0.6;
      table.rotation.x = -Math.PI / 2 - flip;
    }

    logoStage.visible = flip >= Math.PI / 2;
    if (logoStage.visible) {
      front(logoStage);
      const a = Math.PI - flip;
      // Held back while tipped, where it is as wide as the coil was.
      logo.group.position.z = -Math.sin(a) * logoW * 1.1;
      logo.group.rotation.x = a + 0.3 * (1 - inOut(seg(t, 6.4, FLAT[1])));
      const paint = inOut(seg(t, ...FLAT));
      logo.flat.visible = paint > 0;
      logo.flat.material.opacity = paint;
      logo.solid.visible = paint < 1;
    }
  };
  return run(pose);
}
