import { calcWeightPerMeter } from "../utils/copperWeight.js";
import { barlowPressuresMpa } from "../utils/barlow.js";
import { TEMPERS } from "./tempers.js";

/**
 * The sizes in our own downloads, so the website and the PDFs always list the
 * same tube. Change a size here only when the PDF it comes from changes.
 * Weights and pressures are worked out with the calculators' own formulas,
 * which give the same figures as the PDFs.
 */

// General Weight Chart & Packing Details (Parasmani-Copper-Tube-Generic-Weight-Chart.pdf)
export const GENERAL_WALLS = [
  { mm: 0.8, swg: "21" },
  { mm: 0.9, swg: "20" },
  { mm: 1.0, swg: "19" },
  { mm: 1.21, swg: "18" },
  { mm: 1.63, swg: "16" },
];

export const GENERAL_SIZES = [
  ['1/4"', 6.35],
  ['3/8"', 9.53],
  ['1/2"', 12.7],
  ['5/8"', 15.88],
  ['3/4"', 19.05],
  ['7/8"', 22.23],
  ['1"', 25.4],
  ['1-1/8"', 28.58],
  ['1-1/4"', 31.75],
  ['1-3/8"', 34.93],
  ['1-1/2"', 38.1],
  ['1-5/8"', 41.28],
  ['1-3/4"', 44.45],
  ['2-1/8"', 53.98],
].map(([inch, od]) => ({ inch, od, label: `${inch} (${od.toFixed(2)} mm)` }));

const HARD = TEMPERS.find((t) => t.id === "hard-drawn");
const SOFT = TEMPERS.find((t) => t.id === "soft-annealed");

const tube = (temper) => ([inch, od, wall, swg]) => ({
  size: `${inch} (${od.toFixed(2)} mm)`,
  od,
  wall,
  swg,
  id: od - 2 * wall,
  kgPerM: calcWeightPerMeter(od, wall),
  ...(temper && { temper: temper.label, ...barlowPressuresMpa(od, wall, temper) }),
});

// VRV / VRF tubes to JIS H 3300 (Parasmani-VRF-Copper-Tube-Weight-Chart.pdf and data sheet 6.1, 6.2)
export const VRF_HARD = [
  ['1/4"', 6.35, 0.8, "21"],
  ['3/8"', 9.53, 0.8, "21"],
  ['1/2"', 12.7, 0.8, "21"],
  ['5/8"', 15.88, 0.8, "21"],
  ['5/8"', 15.88, 1.0, "19"],
  ['3/4"', 19.05, 0.8, "21"],
  ['3/4"', 19.05, 1.0, "19"],
  ['7/8"', 22.23, 0.8, "21"],
  ['7/8"', 22.23, 1.0, "19"],
  ['1"', 25.4, 0.88, "20"],
  ['1"', 25.4, 1.0, "19"],
  ['1-1/8"', 28.58, 1.0, "19"],
  ['1-1/4"', 31.75, 1.1, "18.5"],
  ['1-3/8"', 34.93, 1.21, "18"],
  ['1-1/2"', 38.1, 1.32, "17.5"],
  ['1-5/8"', 41.28, 1.43, "17"],
].map(tube(HARD));

export const VRF_SOFT = [
  ['1/4"', 6.35, 0.8, "21"],
  ['3/8"', 9.53, 0.8, "21"],
  ['1/2"', 12.7, 0.8, "21"],
  ['5/8"', 15.88, 0.8, "21"],
  ['5/8"', 15.88, 1.0, "19"],
  ['3/4"', 19.05, 1.0, "19"],
].map(tube(SOFT));

// Soft coils to ASTM B 68 (Parasmani-HVAC-R-Copper-Tubes-TDS.pdf, 6.3)
export const COIL_SOFT = [
  ['1/4"', 6.35, 0.61, "23"],
  ['3/8"', 9.53, 0.66, "23"],
  ['1/2"', 12.7, 0.68, "22"],
  ['5/8"', 15.88, 0.69, "22"],
  ['3/4"', 19.05, 0.71, "22"],
  ['3/4"', 19.05, 0.8, "21"],
].map(tube(SOFT));

// Metric tubes (Parasmani-MGPS-Copper-Tubes-TDS.pdf, section 6)
export const METRIC = [
  [10, 0.9],
  [12, 0.7],
  [12, 1.0],
  [15, 0.7],
  [15, 0.9],
  [15, 1.0],
  [22, 0.9],
  [22, 1.0],
  [28, 0.9],
  [28, 1.0],
  [35, 1.2],
  [42, 1.2],
  [54, 1.2],
  [76.1, 1.5],
  [108, 1.5],
].map(([od, wall]) => ({
  size: `${od} mm`,
  od,
  wall,
  swg: null,
  id: od - 2 * wall,
  kgPerM: calcWeightPerMeter(od, wall),
}));
