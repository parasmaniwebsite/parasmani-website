/**
 * Film "Copper wall": straight on, graphic and calm.
 *
 *   one tube, name first -> more tubes roll out from behind it until copper
 *   fills the frame -> they roll back in and the one tube winds into a coil ->
 *   the coil flips like a coin: on its other side is the PT mark, which goes to
 *   its place above the name
 */
import * as THREE from "three";
import { arrive, buildSweptTube, inOut, lerp, out3, seg, straight, track, tubeMats, winding } from "../studio.js";

export const DURATION = 8;

const OUT = [[1.0, 2.1], [1.45, 2.5]]; // the tubes next to the middle one, then the outer two
const IN = [[3.45, 4.2], [3.15, 4.0]];
const WIND = [3.95, 5.4];
const FLIP = [5.7, 6.6];
const SETTLE = [6.45, 7.05]; // the mark goes to its place in the logo
const NAME = 6.6; // the name comes in from here
const FLAT = [7.15, 7.55]; // copper turns into the printed logo
const GAP = 2.08; // between tube middles, in tube radii

const MARKS = [0.5, 0.06, 0.17, 0.28, 0.39, 0.61, 0.72, 0.83, 0.94];

export function makeFilm({ tall, H, maxAniso, stage, film, front, light, logo, logoW, run }) {
  const LEN = tall ? 15.5 : 21;
  const mats = tubeMats(maxAniso);
  const room = stage();
  const tube = buildSweptTube(maxAniso, { prints: MARKS, mats });
  const turn = new THREE.Group();
  turn.add(tube.group);
  room.add(turn);
  const bar = straight(LEN, 1);
  const LETTERS = tall ? 0.15 : 0.18;
  const sides = [1, -1].flatMap((sign) =>
    [0, 1].map((level) => {
      const t = buildSweptTube(maxAniso, { segs: 2, mats });
      t.set(bar, { letters: LETTERS });
      room.add(t.group);
      return { sign, level, group: t.group };
    }),
  );
  const ends = tube.points(bar, 1);

  const logoStage = stage();
  const { outline, inner, letters } = logo.pieces();
  // The mark's pieces hang from the middle of the mark, so it can turn on it.
  const place = new THREE.Vector3(outline.at.x, outline.at.y, 0);
  const mark = new THREE.Group();
  [outline, ...inner].forEach((p) => {
    p.group.position.sub(place);
    mark.add(p.group);
  });
  const rest = new THREE.Group();
  rest.add(mark, ...letters.map((p) => p.group));
  const whole = new THREE.Group();
  whole.add(rest, logo.flat);
  whole.scale.setScalar(logoW);
  logoStage.add(whole);
  const BIG = (H * 0.84) / (outline.size.y * logoW);

  const lean = tall ? -0.45 : 0; // the phone frame is squarer: lay the one tube across it
  const look = track([
    [0, -0.42, 0.0, 0.03 + lean],
    [1.1, -0.2, -0.02, 0.01 + lean * 0.75],
    [2.3, 0.02, -0.06, 0],
    [3.4, 0.2, -0.05, 0],
    [4.3, 0, 0, 0],
    [5.2, 0, 0, 0],
  ]);

  const p = new THREE.Vector3();
  const box = new THREE.Box3();
  const Z = new THREE.Vector3(0, 0, 1);
  const pose = (t) => {
    // The light passes slowly over the copper; it is richest near -1.
    light(lerp(-0.55, -1.1, inOut(seg(t, 0, 5))), 0);
    const flip = inOut(seg(t, ...FLIP)) * Math.PI;

    room.visible = flip < Math.PI / 2;
    if (room.visible) {
      const k = inOut(seg(t, ...WIND));
      const path = winding(k, { len: LEN });
      tube.set(path, { letters: lerp(LETTERS, 0.29, k), show: (i) => (i ? seg(k, 0.75, 1) : 1) });
      const spin = -inOut(seg(t, WIND[0] + 0.25, FLIP[1] + 0.4)) * 4.6;
      tube.group.rotation.z = spin;
      const line = tube.points(path).map((q) => q.applyAxisAngle(Z, spin));
      // Flipped about its own middle.
      const middle = box.setFromPoints(line).getCenter(turn.position);
      tube.group.position.copy(middle).negate();
      turn.rotation.y = flip;

      const open = [0, 1].map((l) => inOut(seg(t, ...OUT[l])) - inOut(seg(t, ...IN[l])));
      sides.forEach(({ sign, level, group }) => {
        group.visible = open[level] > 0.001;
        if (!group.visible) return;
        // Each tube rolls round its neighbour, from behind it to beside it.
        p.set(0, 0, 0);
        for (let l = 0; l <= level; l += 1) {
          const a = (open[l] * Math.PI) / 2;
          p.y += sign * GAP * Math.sin(a);
          p.z -= GAP * Math.cos(a);
        }
        group.position.copy(p);
        // Rolling as it goes: the print comes round to the front at the end.
        group.rotation.x = -sign * (1 - open[level]) * Math.PI * (level + 1) * 0.5;
        ends.forEach((e) => line.push(e.clone().add(p)));
      });

      // A little further off as it flips, so its near side stays in the frame.
      film(room, line, path.R * 1.12, look(t), 0.95, 1 + 0.22 * Math.sin(flip));
    }

    logoStage.visible = flip >= Math.PI / 2;
    if (logoStage.visible) {
      front(logoStage);
      const a = flip - Math.PI;
      const down = inOut(seg(t, ...SETTLE));
      const paint = inOut(seg(t, ...FLAT));
      // First the mark alone, as tall as the coil was; then it takes its place.
      mark.rotation.set(0.25 * (1 - paint), a, 0);
      mark.position.copy(place).multiplyScalar(down);
      mark.position.z = Math.sin(a) * 0.3;
      mark.scale.setScalar(lerp(BIG, 1, down));
      rest.visible = paint < 1;
      letters.forEach((p, n) => arrive(p, out3(seg(t, NAME + n * 0.045, NAME + n * 0.045 + 0.6)), -1.6));
      logo.flat.visible = paint > 0;
      logo.flat.material.opacity = paint;
    }
  };
  return run(pose);
}
