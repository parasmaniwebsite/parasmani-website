import { useMemo } from 'react';
import { TEMPERS } from '../data/tempers';
import { toMm, OD_MAX_MM, WALL_MAX_MM } from '../utils/unitConversion';
import { barlowPressuresMpa } from '../utils/barlow';

/**
 * Modified Barlow's equation, see utils/barlow.js. This hook only validates the
 * inputs and shapes the result for the Pressure Calculator.
 */
export const useBarlowCalculation = ({ od, wall, odUnit, wallUnit, temperId }) => {
  return useMemo(() => {
    // Upper bounds are clamped the same way the reference calculator clamps them;
    // beyond these the modified Barlow form is outside its validated range.
    const typedOd = toMm(od, odUnit);
    const typedWall = toMm(wall, wallUnit);
    const dMm = Math.min(typedOd, OD_MAX_MM);
    const tMm = Math.min(typedWall, WALL_MAX_MM);
    const temper = TEMPERS.find((t) => t.id === temperId) || TEMPERS[0];
    const { uts, sf: safetyFactor } = temper;

    // A wall of half the OD or more leaves no bore — not a tube, so no result.
    const isValid = dMm > 0 && tMm > 0 && tMm < dMm / 2;

    const { burstMpa: burstPressureMpa, workingMpa: workingPressureMpa } = isValid
      ? barlowPressuresMpa(dMm, tMm, temper)
      : { burstMpa: 0, workingMpa: 0 };

    const todRatio = isValid ? tMm / dMm : 0;
    const innerDiameter = isValid ? dMm - 2 * tMm : 0;

    return {
      isValid,
      overLimit: typedOd > OD_MAX_MM || typedWall > WALL_MAX_MM,
      uts,
      safetyFactor,
      todRatio,
      burstPressureMpa,
      workingPressureMpa,
      burstPressureBar: burstPressureMpa * 10,
      workingPressureBar: workingPressureMpa * 10,
      innerDiameter,
      odMm: dMm,
      wallMm: tMm,
    };
  }, [od, wall, odUnit, wallUnit, temperId]);
};
