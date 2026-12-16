// Weight per metre, per the Parasmani reference sheet:
//   kg/m = π × 1000 × t × (OD − t) × 0.00000894
// The 0.00000894 term carries copper's 8.94 g/cm³ density. The result is rounded
// *up* to 3 decimals before any further use, so quoted weights are never short.
// Shared by the Weight Calculator and its printed weight chart, so the two
// can never disagree.
const PI = 3.1416;
const COPPER_DENSITY_FACTOR = 0.00000894;

export function roundUp3(n) {
    return Math.ceil(n * 1000) / 1000;
}

export function calcWeightPerMeter(od_mm, wall_mm) {
    if (od_mm <= 0 || wall_mm <= 0 || wall_mm * 2 >= od_mm) return 0;
    return roundUp3(PI * 1000 * wall_mm * (od_mm - wall_mm) * COPPER_DENSITY_FACTOR);
}
