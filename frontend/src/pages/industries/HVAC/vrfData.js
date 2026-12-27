/**
 * VRF sizes for Parasmani and PTP K-Series, copied from the company's own data
 * sheets (assets/downloads/Spec-Sheets/*-HVAC-R-Copper-Tubes-TDS.pdf). Change
 * them together, or the page and the PDFs disagree.
 *
 * Max working pressure: hard straight lengths with a safety factor of 2, soft
 * coils with a safety factor of 3.
 */

// inch size, OD mm, wall mm, kg per metre, straight length max MPa, coil max MPa
export const VRF_SIZES = [
  ['1/4"', "6.35", "0.80", "0.125", "44.14", "19.15"],
  ['3/8"', "9.53", "0.80", "0.197", "28.35", "12.30"],
  ['1/2"', "12.70", "0.80", "0.268", "20.90", "9.07"],
  ['5/8"', "15.88", "0.80", "0.339", "16.54", "7.17"],
  ['5/8"', "15.88", "1.00", "0.418", "20.89", "9.06"],
  ['3/4"', "19.05", "0.80", "0.411", "13.69", "–"],
  ['3/4"', "19.05", "1.00", "0.507", "17.26", "7.49"],
  ['7/8"', "22.23", "0.80", "0.482", "11.67", "–"],
  ['7/8"', "22.23", "1.00", "0.597", "14.70", "–"],
  ['1"', "25.40", "0.88", "0.607", "11.23", "–"],
  ['1"', "25.40", "1.00", "0.686", "12.81", "–"],
  ['1 1/8"', "28.58", "1.00", "0.775", "11.34", "–"],
  ['1 1/4"', "31.75", "1.10", "0.947", "11.23", "–"],
  ['1 3/8"', "34.93", "1.21", "1.146", "11.23", "–"],
  ['1 1/2"', "38.10", "1.32", "1.364", "11.23", "–"],
  ['1 5/8"', "41.28", "1.43", "1.601", "11.23", "–"],
];

export const VRF_POINTS = [
  ["Straight lengths", "Hard drawn, 3 m, for mains, risers and headers"],
  ["Pancake coils", "Soft annealed, 15.24 m, for branch lines to indoor units"],
  ["Refrigerants", "R410A, R32, R22, R134a, R600 and R600a"],
  ["Inside the tube", "Cleaned and sealed at both ends, residue of 0.038 g/m² or less"],
];
