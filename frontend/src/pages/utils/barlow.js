// Modified Barlow's equation for copper tube burst and working pressure.
//   P_burst   = 2 * UTS * t / (D - 0.8 * t)
//   P_working = P_burst / SF
//
// UTS is in MPa, so both pressures come out in MPa. Burst is rounded to 2 dp
// *before* dividing by SF, which mirrors the published Parasmani spreadsheet,
// so working pressures match the printed tables rather than drifting by a
// fraction of a bar. Shared by the Pressure Calculator (useBarlowCalculation)
// and the size chart page, so the two can never disagree.
export const round2 = (n) => Math.round(n * 100) / 100;

/** Burst and working pressure in MPa for OD and wall in mm. `temper` is a TEMPERS entry. */
export function barlowPressuresMpa(dMm, tMm, temper) {
  const { uts, sf } = temper;
  const burstMpa = round2((2 * uts * tMm) / (dMm - 0.8 * tMm));
  const workingMpa = round2(burstMpa / sf);
  return { burstMpa, workingMpa };
}
