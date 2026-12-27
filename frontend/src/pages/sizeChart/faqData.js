import { barlowPressuresMpa } from "../utils/barlow.js";
import { TEMPERS } from "../data/tempers.js";
import { SWG_TO_MM } from "../utils/unitConversion.js";

const bar38 = (temperId) =>
  Math.round(barlowPressuresMpa(9.53, 0.8, TEMPERS.find((t) => t.id === temperId)).workingMpa * 10);
const idOf = (wall) => (9.53 - 2 * wall).toFixed(2);
const mm = (gauge) => SWG_TO_MM[gauge].toFixed(3);

/**
 * Size chart FAQs, shown on the page and used for its FAQPage schema
 * (seo/faqSources.js). Every number comes from the chart's own data.
 */
export const FAQ_DATA = [
  {
    id: "faq-1",
    question: "What sizes do AC copper pipes come in?",
    answer:
      'Common refrigeration copper tube sizes are 1/4" (6.35 mm), 3/8" (9.53 mm), 1/2" (12.70 mm), 5/8" (15.88 mm), 3/4" (19.05 mm), 7/8" (22.23 mm) and 1-1/8" (28.58 mm). The size is the outside diameter. Parasmani makes seamless copper tube from 6 mm to 130 mm OD and 0.70 mm to 3.25 mm wall.',
  },
  {
    id: "faq-2",
    question: "What is 22 gauge copper pipe in mm?",
    answer: `22 SWG is ${mm(22)} mm, usually quoted as 0.71 mm. The other common gauges are 21 SWG (${mm(21)} mm), 20 SWG (${mm(20)} mm), 19 SWG (${mm(19)} mm) and 18 SWG (${mm(18)} mm). A higher gauge number means a thinner wall.`,
  },
  {
    id: "faq-3",
    question: "How do I convert inch copper tube sizes to mm?",
    answer:
      'Multiply the inch size by 25.4. For example 1/4" is 6.35 mm, 1/2" is 12.70 mm and 1-1/8" is 28.58 mm. Refrigeration tube sizes are outside diameter, and a few inch sizes are rounded: 3/8" is 9.525 mm, listed as 9.53 mm.',
  },
  {
    id: "faq-4",
    question: 'What is the inside diameter of 3/8" copper tube?',
    answer: `It depends on the wall. A 3/8" (9.53 mm) tube has an inside diameter of ${idOf(0.66)} mm with a 0.66 mm wall, ${idOf(0.8)} mm with 0.80 mm and ${idOf(1.0)} mm with 1.00 mm. Inside diameter is the outside diameter minus twice the wall.`,
  },
  {
    id: "faq-5",
    question: "How much pressure can copper tube take?",
    answer: `It depends on the outside diameter, the wall thickness and the temper. As an example, a 3/8" tube with a 0.80 mm wall in soft annealed temper has a calculated working pressure of about ${bar38("soft-annealed")} bar, and ${bar38("hard-drawn")} bar in hard drawn temper. The tables above use the same formula as our Pressure Calculator, for any size you need.`,
  },
  {
    id: "faq-6",
    question: "What wall thickness do I need for R32?",
    answer:
      "R32 runs at pressures similar to, and slightly above, R410A, and both are higher than R22. So a wall that was enough for an R22 system may not be enough for the same OD on R32. Check the equipment maker's installation data, and use the Pressure Calculator to compare your wall against the working pressure.",
  },
];
