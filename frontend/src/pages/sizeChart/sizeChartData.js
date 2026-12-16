import { CHART_SIZES } from "../weightCalculator/weightChartData.js";
import { calcWeightPerMeter } from "../utils/copperWeight.js";
import { barlowPressuresMpa } from "../utils/barlow.js";
import { SWG_TO_MM } from "../utils/unitConversion.js";
import { TEMPERS } from "../data/tempers.js";

/**
 * Size chart rows: every OD and wall pair on the weight chart, with inside
 * diameter, weight and working pressure worked out by the same code the
 * Weight Calculator and Pressure Calculator use, so the pages always agree.
 */

const SOFT = TEMPERS.find((t) => t.id === "soft-annealed");
const HARD = TEMPERS.find((t) => t.id === "hard-drawn");

/** SWG number for a wall in mm, where the wall is a standard gauge. */
export const swgFor = (wallMm) => {
  const gauge = Object.keys(SWG_TO_MM).find((g) => Math.abs(SWG_TO_MM[g] - wallMm) < 0.005);
  return gauge ? `${gauge} SWG` : null;
};

/** Working pressure in bar (modified Barlow, working = burst / safety factor). */
export const workingBar = (odMm, wallMm, temper) =>
  Math.round(barlowPressuresMpa(odMm, wallMm, temper).workingMpa * 10);

export const SIZE_ROWS = CHART_SIZES.flatMap((size) =>
  size.walls.map((wall) => ({
    size: size.label,
    od: size.od,
    wall,
    swg: swgFor(wall),
    id: size.od - 2 * wall,
    kgPerM: calcWeightPerMeter(size.od, wall),
    softBar: workingBar(size.od, wall, SOFT),
    hardBar: workingBar(size.od, wall, HARD),
  })),
);

/** One row by size label and wall, for the FAQ answers. */
export const rowFor = (sizeLabelStart, wall) =>
  SIZE_ROWS.find((r) => r.size.startsWith(sizeLabelStart) && r.wall === wall);
