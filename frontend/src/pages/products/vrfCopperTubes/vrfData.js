/**
 * PTP K-Series sizes and tolerances, copied from the company's own data sheet
 * (assets/downloads/Spec-Sheets/PTP-K-Series-HVAC-R-Copper-Tubes-TDS.pdf,
 * sections 4, 5 and 6). Change both together, or the page and the PDF disagree.
 *
 * Bursting pressure there follows P = 2 x UTS x t / (D - 0.8t), with 315 MPa for
 * hard and 205 MPa for soft tube. Working pressure is that divided by 2 (hard)
 * or 3 (soft).
 */

// inch size, OD mm, wall mm, kg per metre, kg per 3 m pipe, max working MPa, bursting MPa
export const HARD_SIZES = [
  ['1/4"', "6.35", "0.80", "0.125", "0.380", "44.14", "88.27"],
  ['3/8"', "9.53", "0.80", "0.197", "0.600", "28.35", "56.69"],
  ['1/2"', "12.70", "0.80", "0.268", "0.810", "20.90", "41.79"],
  ['5/8"', "15.88", "0.80", "0.339", "1.020", "16.54", "33.07"],
  ['5/8"', "15.88", "1.00", "0.418", "1.260", "20.89", "41.78"],
  ['3/4"', "19.05", "0.80", "0.411", "1.240", "13.69", "27.38"],
  ['3/4"', "19.05", "1.00", "0.507", "1.530", "17.26", "34.52"],
  ['7/8"', "22.23", "0.80", "0.482", "1.450", "11.67", "23.34"],
  ['7/8"', "22.23", "1.00", "0.597", "1.800", "14.70", "29.40"],
  ['1"', "25.40", "0.88", "0.607", "1.830", "11.23", "22.45"],
  ['1"', "25.40", "1.00", "0.686", "2.060", "12.81", "25.61"],
  ['1 1/8"', "28.58", "1.00", "0.775", "2.330", "11.34", "22.68"],
  ['1 1/4"', "31.75", "1.10", "0.947", "2.850", "11.23", "22.45"],
  ['1 3/8"', "34.93", "1.21", "1.146", "3.440", "11.23", "22.45"],
  ['1 1/2"', "38.10", "1.32", "1.364", "4.100", "11.23", "22.45"],
  ['1 5/8"', "41.28", "1.43", "1.601", "4.810", "11.23", "22.45"],
];

// inch size, OD mm, wall mm, kg per metre, kg per 15.24 m coil, max working MPa, bursting MPa
export const SOFT_SIZES = [
  ['1/4"', "6.35", "0.80", "0.125", "1.900", "19.15", "57.44"],
  ['3/8"', "9.53", "0.80", "0.197", "3.000", "12.30", "36.90"],
  ['1/2"', "12.70", "0.80", "0.268", "4.100", "9.07", "27.20"],
  ['5/8"', "15.88", "0.80", "0.339", "5.150", "7.17", "21.52"],
  ['5/8"', "15.88", "1.00", "0.418", "6.350", "9.06", "27.19"],
  ['3/4"', "19.05", "1.00", "0.507", "7.750", "7.49", "22.47"],
];

// OD band, tolerance on mean OD, then on mean wall by nominal wall (mm)
export const TOLERANCES = [
  ["Over 3 to 16 mm", "± 0.05", "± 0.06", "± 0.08"],
  ["Over 16 to 25 mm", "± 0.06", "± 0.06", "± 0.09"],
  ["Over 25 to 50 mm", "± 0.08", "± 0.08", "± 0.09"],
];

export const GLANCE = [
  ["What it is", "Seamless copper tube and coil for VRF and VRV refrigerant lines"],
  ["Copper", "C12200 DHP copper, 99.90% minimum purity, 0.015 to 0.040% phosphorus"],
  ["Straight lengths", "Hard, half hard or quarter hard. VRF sizes 1/4\" to 1 5/8\", in 3 m pipes"],
  ["Coils", "Soft annealed. VRF sizes 1/4\" to 3/4\", in 15.24 m coils"],
  ["VRF size standard", "JIS H 3300"],
  ["Inside cleanliness", "Residue of 0.038 g/m² or less, sealed at both ends"],
  ["Refrigerants", "R410A, R32, R22, R134a, R600 and R600a"],
  ["Documents", "Manufacturer's test certificate with every dispatch, traceable to the lot number on the tube"],
];

export const TEMPERS = [
  ["Branch lines to indoor units", "Soft annealed coil", "Bends by hand around the building, so there are fewer joints"],
  ["Mains, risers and headers", "Hard straight lengths", "Stays straight and rigid between supports"],
];

export const TESTS = [
  "Chemical composition",
  "Hydrostatic pressure",
  "Eddy current",
  "Freedom from defects",
  "Pneumatic pressure",
  "Drift expanding",
  "Flattening",
  "Hydrogen embrittlement",
  "Internal cleanliness",
];
