import * as THREE from "three/webgpu";
import { buildFitting, fittingMats } from "../../../src/components/product3d/fittingsScene.js";
import { TAU, bolt, box, channel, clamp, clamp2, concrete, darkRoom, hotCopper, lathe, lens, paint, panel, printLength, realInk, seeded, softLens, steel, tube } from "./props.js";

/* Copper tubes stacked into a wall. */
const wall = (scene, rows, { letters = 0.13, turn = 0, from = -30, to = 90, gap = 9, starts = [] } = {}) => {
  const long = printLength(letters);
  rows.forEach((y, r) => {
    const start = starts[r] ?? -20 + Math.random() * (long + gap);
    const prints = Array.from({ length: 8 }, (_, i) => start + (i - 1) * (long + gap));
    const t = tube(from, to, { prints, letters, turn: turn + (Math.random() - 0.5) * 0.03 });
    t.position.y = y;
    t.position.z = (Math.random() - 0.5) * 0.12;
    scene.add(t);
  });
};

export const LOOKS = {
  /* Close along the wall of tubes, one strip light raking down it. */
  "wall-along": ({ aspect, tall }) => {
    seeded(7);
    const scene = darkRoom();
    wall(scene, Array.from({ length: 11 }, (_, i) => 6.1 - i * 2.03), { turn: 0.02, starts: [2, -9, 3, -3, 8, -6, 4, 0, 6, -4, 3] });
    panel(scene, "#fff4e8", 7, 60, 1.6, [14, 17, 10], [14, 2, 0]);
    // A large soft light in front, brightest high up: it gives the tubes their body.
    [0.95, 0.8, 0.62, 0.42, 0.22].forEach((s, i) => panel(scene, "#ffeede", s, 110, 7, [30, 16 - i * 7, 34], [30, 16 - i * 7, 0]));
    panel(scene, "#8fb0e0", 1.4, 5, 16, [-34, 4, 12], [0, 0, 0]);
    const camera = tall ? lens(aspect, 44, [-7, 3, 13], [2, -1.2, 0]) : lens(aspect, 32, [-13, 2.6, 12], [4, -1.4, 0]);
    return { scene, camera };
  },

  /* A pile of tubes on steel beams, seen at the cut ends. */
  "wall-ends": ({ aspect, tall }) => {
    seeded(11);
    const scene = darkRoom(0.006);
    const pile = new THREE.Group();
    const letters = 0.2;
    const long = printLength(letters);
    const across = [9, 8, 7, 6, 5];
    across.forEach((n, row) => {
      for (let i = 0; i < n; i += 1) {
        const out = -(Math.random() ** 2) * 1.1;
        const side = i === 0 || row === across.length - 1;
        const at = side ? [out + 1.6 + long / 2 + Math.random() * 1.2] : [];
        const t = tube(out, 95, { letters, turn: i === 0 ? 0.06 : 0.1, prints: at.concat(side ? [at[0] + long + 6] : []), bow: 0.012 });
        t.position.set(0, 1 + row * 1.752, -(i - (n - 1) / 2) * 2.02);
        pile.add(t);
      }
    });
    pile.rotation.y = Math.PI / 2;
    scene.add(pile);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), concrete([12, 12], 0.42));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.6;
    scene.add(floor);
    const dark = steel([4, 1], { tone: 0.4, rough: 0.45 });
    [-30, -54].forEach((z) => {
      const beam = box(25, 1.6, 1.8, dark, 0.08);
      beam.position.set(0, -0.8, z);
      scene.add(beam);
      [-1, 1].forEach((side) => {
        const stop = box(1, 5, 1.8, dark, 0.08);
        stop.position.set(side * 9.75, 2.4, z);
        scene.add(stop);
      });
    });
    panel(scene, "#fff8f0", 10, 7, 34, [-12, 26, -12], [0, 5, -12]);
    // Stands where the near tubes mirror it towards the camera.
    panel(scene, "#fff4ea", 0.95, 56, 13, [42, 8.5, -54], [0, 8.5, -54]);
    panel(scene, "#fff4ea", 0.7, 56, 14, [42, 22, -54], [0, 22, -54]);
    panel(scene, "#ffeede", 3, 24, 9, [-24, 5, 34], [0, 4, 0]);
    panel(scene, "#b4c8ea", 7, 2.5, 12, [32, 6, 10], [6, 3, -3]);
    const camera = tall ? lens(aspect, 40, [15, 9, 21], [2.2, 1.6, -2]) : lens(aspect, 32, [25, 8.2, 18.5], [4.4, 1.2, -5.5]);
    return { scene, camera };
  },

  /* Copper coming out of the press glowing hot and cooling as it goes. */
  made: ({ aspect, tall }) => {
    seeded(23);
    const scene = darkRoom(0.004);
    const cold = steel([2, 2], { tone: 0.5, rough: 0.36 });
    const block = paint("#343b46", [1, 1], 0.7);
    const letters = 0.13;
    const long = printLength(letters);
    const END = 80;
    // Colours of hot copper: near yellow at the die, orange, dull red, then none.
    const heat = (u) => {
      const k = clamp(1 - (u * (END + 4) - 4) / 10.5, 0, 1);
      return [k ** 1.7, 0.3 * k ** 2.5, 0.05 * k ** 3.6];
    };
    scene.add(tube(-4, END, { mat: hotCopper(heat, 4.2), letters, turn: 0.055, prints: [10.6 + long / 2, 17 + long * 1.5], bow: 0.02 }));

    // The press: a heavy plate, the die in its holder, a ring of bolts.
    const plate = box(5, 22, 22, block, 0.25);
    plate.position.set(-3.4, 0, 0);
    scene.add(plate);
    const holder = lathe(
      [[1.03, -1], [1.03, 0.0], [1.25, 0.18], [2.3, 0.24], [2.42, 0.12], [2.5, -0.1], [2.62, -0.1], [2.7, 0.3], [4.3, 0.34], [4.45, 0.2], [4.5, -0.45], [4.75, -0.45], [4.85, 0.02], [6.2, 0.06], [6.4, -0.14], [6.4, -1]],
      cold,
      192,
    );
    holder.rotation.z = -Math.PI / 2;
    scene.add(holder);
    for (let i = 0; i < 8; i += 1) {
      const a = ((i + 0.5) / 8) * TAU;
      const b = bolt(0.42, cold);
      b.position.set(0.05, Math.cos(a) * 5.5, Math.sin(a) * 5.5);
      b.rotation.z = -Math.PI / 2;
      scene.add(b);
    }
    [[8.4, 8.4], [8.4, -8.4], [-8.4, 8.4], [-8.4, -8.4]].forEach(([y, z]) => {
      const nut = lathe([[0, 1.5], [1.25, 1.5], [1.4, 1.35], [1.4, 0.4], [2.1, 0.4], [2.15, 0.3], [2.15, 0]], cold, 6);
      nut.rotation.z = -Math.PI / 2;
      nut.position.set(-0.9, y, z);
      scene.add(nut);
    });

    // The run-out table: waisted rollers in a steel frame.
    for (let i = 0; i < 9; i += 1) {
      const x = 6.4 + i * 6.6;
      const roll = lathe([[0, -3], [1.5, -3], [1.62, -2.9], [1.62, -2.1], [0.85, -0.5], [0.8, 0], [0.85, 0.5], [1.62, 2.1], [1.62, 2.9], [1.5, 3], [0, 3]], cold);
      roll.rotation.x = Math.PI / 2;
      roll.position.set(x, -1.83, 0);
      const axle = lathe([[0, -4.4], [0.42, -4.4], [0.42, 4.4], [0, 4.4]], cold, 48);
      axle.rotation.x = Math.PI / 2;
      axle.position.copy(roll.position);
      scene.add(roll, axle);
      [-3.9, 3.9].forEach((z) => {
        const bearing = box(1.9, 1.7, 0.9, block, 0.16);
        bearing.position.set(x, -1.9, z);
        scene.add(bearing);
        [-0.62, 0.62].forEach((dx) => {
          const b = bolt(0.17, cold);
          b.position.set(x + dx, -1.05, z);
          scene.add(b);
        });
      });
    }
    [-3.9, 3.9].forEach((z) => {
      const rail = box(76, 1.5, 1.5, block, 0.1);
      rail.position.set(37.4, -3.5, z);
      scene.add(rail);
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), concrete([14, 14], 0.3));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -13;
    scene.add(floor);

    // Hall lights: a long row overhead behind the tube, a cool window far off.
    panel(scene, "#fff6ec", 8, 70, 2.2, [30, 24, -20], [26, 0, 0]);
    // Soft light where the tube's near side mirrors it: the name shows on it.
    panel(scene, "#fff4ea", 1.1, 90, 13, [-28, 17, 42], [-28, 10, 0]);
    panel(scene, "#fff4ea", 0.6, 90, 12, [-28, 4, 42], [-28, 4, 0]);
    // Beside the table, for the face of the die and the bolts.
    panel(scene, "#ffeedd", 1.6, 40, 19, [46, -3, -34], [0, 0, 0]);
    panel(scene, "#d3def0", 9, 8, 12, [30, 22, 30], [2, -2, 0]);
    const camera = tall ? softLens(aspect, 42, [21, 7.4, 19], [7.6, -2.4, 0], [15, 0, 1], 0.12) : softLens(aspect, 33, [23, 6.4, 26], [11.4, -3, 0], [16, 0, 1], 0.1);
    return { scene, camera, bounces: 6 };
  },

  /* Tubes fixed along a plant room wall, joined by the real fittings. */
  installed: ({ aspect, tall }) => {
    seeded(31);
    const scene = darkRoom(0.005);
    const zinc = steel([1, 6], { tone: 0.55, rough: 0.5, along: false });
    const mats = fittingMats(8);
    const BACK = -3.6;
    const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(140, 60), concrete([5, 2.15], 0.4));
    wallMesh.position.z = BACK;
    scene.add(wallMesh);

    const letters = 0.125;
    const long = printLength(letters);
    const run = (x0, x1, y, prints = [], o = {}) => {
      const t = tube(x0, x1, { prints, letters, turn: 0.02, bow: 0.01, ...o });
      t.position.y = y;
      scene.add(t);
    };
    const upright = (x, y0, y1) => {
      const t = tube(y0, y1, { bow: 0.01 });
      t.rotation.z = Math.PI / 2;
      t.position.x = x;
      scene.add(t);
    };
    const fit = (type, x, y, angle = 0, over = false) => {
      const f = realInk(buildFitting(type, mats, 8).group);
      if (over) f.rotation.x = Math.PI;
      const g = new THREE.Group();
      g.add(f);
      g.rotation.z = angle;
      g.position.set(x, y, 0);
      scene.add(g);
    };
    const J = 1.5; // how deep a tube sits in a socket
    // Top line: straight through, with one coupling.
    run(-70, 10.6, 5, [-6 + long / 2]);
    run(10.6, 70, 5, [21 + long / 2]);
    fit("coupling", 10.6, 5);
    // Middle line: a tee sends a branch down.
    const half = 1.5 + 1.2;
    run(-70, -9 - half + J, 0.4, [-19 - long / 2]);
    run(-9 + half - J, 70, 0.4, [-4.6 + long / 2]);
    fit("tee", -9, 0.4, 0, true);
    upright(-9, -40, 0.4 - half + J);
    // Bottom line: comes in from the right and turns down.
    fit("elbow90", -2 + 3.1, -4.2, Math.PI);
    run(1.1 - J, 70, -4.2, [4 + long / 2]);
    upright(-2, -40, -4.2 - 3.1 + J);

    [-17.5, 18.6, 40].forEach((x) => {
      const c = channel(70, zinc);
      c.position.set(x, 0, BACK);
      scene.add(c);
      [5, 0.4, -4.2].forEach((y) => {
        if (x < 0 && y === -4.2) return;
        const k = clamp2(zinc, 3);
        k.position.set(x, y, 0);
        scene.add(k);
      });
    });

    // A lamp high on the wall, raking down; soft light from the room in front.
    panel(scene, "#fff3e4", 40, 26, 1.6, [2, 17, 5.5], [1, 0, -2]);
    panel(scene, "#fff4ea", 1.0, 80, 12, [20, 17, 36], [20, 8, 0]);
    panel(scene, "#fff4ea", 0.75, 80, 12, [20, 5, 38], [20, 5, 0]);
    panel(scene, "#a8c0ea", 2.2, 4, 20, [-40, 4, 16], [-6, 0, 0]);
    const camera = tall ? lens(aspect, 44, [-11, 1, 25], [-2.2, -3.4, 0]) : lens(aspect, 33, [-13, 0.4, 28], [1.5, -2.6, 0]);
    return { scene, camera };
  },
};
