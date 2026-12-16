import { calcWeightPerMeter } from "../utils/copperWeight.js";

const kg = (od, t) => calcWeightPerMeter(od, t).toFixed(3);
const kg3m = (od, t) => (calcWeightPerMeter(od, t) * 3).toFixed(2);

/**
 * Weight Calculator FAQs, shown on the page and used for its FAQPage schema
 * (seo/faqSources.js). Every number comes from the calculator's own formula.
 */
export const FAQ_DATA = [
  {
    id: "faq-1",
    question: "How do you calculate the weight of a copper pipe per metre?",
    answer: `Weight (kg/m) = π × wall thickness × (OD − wall thickness) × 8.94 ÷ 1000, with OD and wall in millimetres. 8.94 g/cm³ is the density of copper. For example, a 15 mm × 0.71 mm tube weighs ${kg(15, 0.71)} kg per metre.`,
  },
  {
    id: "faq-2",
    question: "What is the weight of a 15 mm copper pipe per metre?",
    answer: `It depends on the wall thickness: ${kg(15, 0.71)} kg/m at 0.71 mm, ${kg(15, 0.91)} kg/m at 0.91 mm and ${kg(15, 1.0)} kg/m at 1.00 mm.`,
  },
  {
    id: "faq-3",
    question: "How much does a 3 m length of 15 mm copper pipe weigh?",
    answer: `About ${kg3m(15, 0.71)} kg at 0.71 mm wall, ${kg3m(15, 0.91)} kg at 0.91 mm and ${kg3m(15, 1.0)} kg at 1.00 mm. Parasmani straight tubes come in 3 m standard lengths.`,
  },
  {
    id: "faq-4",
    question: "What is the weight of 22 mm and 28 mm copper pipe per metre?",
    answer: `22 mm × 1.00 mm weighs ${kg(22, 1.0)} kg/m and 28 mm × 1.00 mm weighs ${kg(28, 1.0)} kg/m. Use the chart above for other wall thicknesses.`,
  },
  {
    id: "faq-5",
    question: "Is the actual weight the same as the chart?",
    answer:
      "The chart and calculator give theoretical weight. Real tubes vary slightly within the tolerances of the standard they are made to (such as IS 10773, ASTM B280 or EN 12735), so confirm the invoiced weight with your supplier.",
  },
  {
    id: "faq-6",
    question: "Why is copper tube sold by weight?",
    answer:
      "Copper is priced by the kilogram, tracking the LME copper price, so tube cost depends on how much metal is in it. A thicker wall or larger OD means more copper per metre and a higher price per metre.",
  },
];
