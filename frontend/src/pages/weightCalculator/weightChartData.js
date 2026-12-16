import { calcWeightPerMeter } from "../utils/copperWeight.js";

/**
 * Copper tube weight chart: theoretical kg per metre for common sizes, from
 * the same formula the calculator uses. Rows are the OD sizes buyers search
 * for most (inch ACR sizes and metric plumbing sizes); columns are the common
 * wall thicknesses. A cell is empty where that wall is not used on that OD.
 */
export const CHART_WALLS = [
  { mm: 0.71, label: "0.71 mm (22 SWG)" },
  { mm: 0.81, label: "0.81 mm (21 SWG)" },
  { mm: 0.91, label: "0.91 mm (20 SWG)" },
  { mm: 1.0, label: "1.00 mm" },
  { mm: 1.22, label: "1.22 mm (18 SWG)" },
];

export const CHART_SIZES = [
  { od: 6.35, label: '1/4" (6.35 mm)', walls: [0.71, 0.81] },
  { od: 9.52, label: '3/8" (9.52 mm)', walls: [0.71, 0.81, 0.91] },
  { od: 12.7, label: '1/2" (12.70 mm)', walls: [0.71, 0.81, 0.91] },
  { od: 15, label: "15 mm", walls: [0.71, 0.91, 1.0] },
  { od: 15.88, label: '5/8" (15.88 mm)', walls: [0.81, 0.91, 1.0] },
  { od: 19.05, label: '3/4" (19.05 mm)', walls: [0.91, 1.0, 1.22] },
  { od: 22, label: "22 mm", walls: [0.91, 1.0, 1.22] },
  { od: 22.22, label: '7/8" (22.22 mm)', walls: [0.91, 1.0, 1.22] },
  { od: 28, label: "28 mm", walls: [0.91, 1.0, 1.22] },
  { od: 28.58, label: '1-1/8" (28.58 mm)', walls: [1.0, 1.22] },
  { od: 35, label: "35 mm", walls: [1.0, 1.22] },
  { od: 42, label: "42 mm", walls: [1.0, 1.22] },
  { od: 54, label: "54 mm", walls: [1.22] },
];

/** kg/m for a chart cell, or null where the wall is not listed for that OD. */
export const chartWeight = (size, wallMm) =>
  size.walls.includes(wallMm) ? calcWeightPerMeter(size.od, wallMm) : null;
