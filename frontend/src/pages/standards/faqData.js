/**
 * Standards comparison FAQs, shown on the page and used for its FAQPage schema
 * (seo/faqSources.js). Facts match the IS 10773 and standards blog posts and
 * the product and industry pages. Only faq-7 names an edition year (from the BIS
 * record for IS 10773:2025), so it is the one to update at the next revision.
 */
export const FAQ_DATA = [
  {
    id: "faq-1",
    question: "Is IS 10773 the same as ASTM B280?",
    answer:
      "No. Both cover seamless copper tube for air conditioning and refrigeration, but ASTM B280 is an American standard and IS 10773 is the Indian one. A tube made to ASTM B280 still needs a BIS licence to IS 10773 to be sold in India as AC and refrigeration tube.",
  },
  {
    id: "faq-2",
    question: "Can EN 1057 copper tube be used for refrigeration?",
    answer:
      "No. EN 1057 is a water and gas standard for plumbing and heating. Refrigerant lines need refrigeration-grade tube, to EN 12735 or ASTM B280, which controls internal cleanliness and is supplied capped. Plumbing tube is not made to that cleanliness.",
  },
  {
    id: "faq-3",
    question: "Which standard is used for medical gas copper pipe?",
    answer:
      "BS EN 13348 (EN 13348). It requires Half Hard (R250) temper and much stricter internal cleanliness than a general copper tube standard, because the gas in these pipes is breathed by patients. Parasmani medical gas tubes are made to BS EN 13348.",
  },
  {
    id: "faq-4",
    question: "Is the ISI mark compulsory on AC copper pipe in India?",
    answer:
      "Yes. AC and refrigeration copper tube sold in India, made here or imported, must be certified by BIS to IS 10773 and carry the ISI mark under a valid BIS licence. Check the CM/L licence number printed on the tube in the BIS Care app.",
  },
  {
    id: "faq-5",
    question: "What is the difference between EN 12735 and EN 1057?",
    answer:
      "EN 12735 is the European standard for copper tube in air conditioning and refrigeration, and is tight on internal cleanliness and residual carbon. EN 1057 covers copper tube for water and gas in sanitary and heating work. They are not interchangeable.",
  },
  {
    id: "faq-6",
    question: "Which copper tube standard should I specify for an Indian project?",
    answer:
      "Match the standard to the job: IS 10773 with the ISI mark for AC and refrigeration, BS EN 13348 for medical gas, and EN 1057 for plumbing, water and gas. If the drawings quote a foreign standard such as ASTM B280 or EN 12735 for an AC line, ask for tube that meets it and also carries a BIS licence to IS 10773.",
  },
  {
    id: "faq-7",
    question: "Which edition of IS 10773 is current?",
    answer:
      "IS 10773:2025, the second revision. It replaces IS 10773:1995, which BIS lists as withdrawn. The new edition adds inner groove tubes, hard drawn supply, new copper grade names and its own tolerance tables. Quote IS 10773:2025 in new specifications.",
  },
];
