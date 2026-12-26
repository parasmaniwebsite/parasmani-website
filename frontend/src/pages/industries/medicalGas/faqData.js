/**
 * FAQ content for this page's accordion.
 *
 * Its own module because seo/faqSources.js re-exports it as FAQPage markup and
 * eslint's react-refresh rule (correctly) refuses shared constants exported
 * from a component file. One array, rendered and marked up from the same
 * place -- structured data has to match what the visitor can see.
 */

export const FAQ_DATA = [
  {
    id: "faq-1",
    question: "Which temper is used for medical gas copper tube?",
    answer: "Half Hard (R250) is our standard supply for BS EN 13348 tube. UK guidance HTM 02-01 also lists Hard (R290) for 35 mm and above, and annealed (R220) coils. Hard tube is not suitable for bending. We supply R290 on request, so follow the temper given in your project specification."
  },
  {
    id: "faq-2",
    question: "What brazing rod should be used for medical gas copper joints?",
    answer: "For copper-to-copper medical gas joints, HTM 02-01 specifies CP104 silver-copper-phosphorus brazing alloy to BS EN ISO 17672, without flux, with oxygen-free nitrogen flowing inside the pipe. The nitrogen stops oxide scale forming on the inner wall, which matters most in oxygen lines. Follow your project specification if it names another alloy."
  },
  {
    id: "faq-3",
    question: "What is the cleanliness limit for medical gas tubes?",
    answer: "BS EN 13348 limits total residual carbon on the inner surface to 0.20 mg/dm², measured by the EN 723 method. Parasmani MGPS tubes are chemically degreased after the final draw pass and checked against this limit before packing. End caps are fitted immediately after degreasing. Mill test certificates confirming cleanliness are available on request."
  },
  {
    id: "faq-4",
    question: "Do you supply test certificates and can I see them before ordering?",
    answer: "Yes. Parasmani MGPS mill test certificates (MTC) covering chemical composition (Cu%, P%), mechanical properties (tensile strength, elongation, hardness), and dimensional inspection are available for every batch. For critical hospital projects, third-party lab test reports can also be arranged. Mention your documentation requirements at enquiry stage — we prepare batch-level MTC alongside every project order."
  },
  {
    id: "faq-5",
    question: "Do you have project references for hospital installations?",
    answer: "Parasmani MGPS copper tubes have been supplied for medical gas pipeline systems across government and private hospital projects in India, through MGPS turnkey contractors and system integrators. Project references and MTC documentation are available on request — contact our sales team with your project or consultant details and we will provide the relevant supply history."
  }
];
