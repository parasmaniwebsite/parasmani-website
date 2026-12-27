import { VRF_HARD, VRF_SOFT, COIL_SOFT, METRIC } from "../data/tubeSizes.js";

const same = (a) => (b) => a.od === b.od && a.wall === b.wall;

/** Every inch size in our HVAC/R data sheet, once each, smallest first. */
export const INCH_ROWS = [...VRF_HARD, ...COIL_SOFT]
  .filter((row, i, all) => all.findIndex(same(row)) === i)
  .sort((a, b) => a.od - b.od || a.wall - b.wall);

export const METRIC_ROWS = METRIC;

/** Working and bursting pressure rows, in the order of the data sheet. */
export const PRESSURE_ROWS = [
  ...VRF_HARD.map((r) => ({ ...r, made: "VRV / VRF, JIS H 3300" })),
  ...VRF_SOFT.map((r) => ({ ...r, made: "VRV / VRF, JIS H 3300" })),
  ...COIL_SOFT.map((r) => ({ ...r, made: "AC coils, ASTM B 68" })),
];
