import { Link } from "react-router-dom";
import SpecHero from "./specPages/SpecHero";
import SpecTableSection from "./specPages/SpecTableSection";
import SpecFAQSection from "./specPages/SpecFAQSection";
import SpecCTA from "./specPages/SpecCTA";
import { FAQ_DATA } from "./standards/faqData";

const INTRO =
  "IS 10773, ASTM B280, EN 12735, EN 1057, EN 13348 and JIS H3300 side by side: what each covers, where it is used and what it guarantees.";

const LINK = "text-[#9A5B2B] underline underline-offset-2 hover:text-[#19234D]";

// Facts from the IS 10773 and standards blog posts and the product and industry pages.
const STANDARDS = [
  ["IS 10773", "India", "Seamless copper tubes for air conditioning and refrigeration", "AC and refrigeration lines", "mm and inch", "Controlled", "Required for AC and refrigeration tube sold in India, under BIS licence with ISI mark"],
  ["ASTM B280", "USA", "Seamless copper tube for air conditioning and refrigeration field service", "US-specification AC and refrigeration projects", "inch", "Controlled: supplied cleaned, dehydrated and capped", "Does not replace the BIS licence to IS 10773"],
  ["EN 12735-1", "Europe", "Seamless round copper tubes for air conditioning and refrigeration", "Refrigerant lines on EN-specification projects", "mm", "Tight: internal cleanliness and residual carbon", "Does not replace the BIS licence to IS 10773"],
  ["EN 1057", "Europe", "Copper tube for water and gas in sanitary and heating applications", "Plumbing, potable water, gas and heating", "mm", "Not a refrigerant standard", "Water and gas, not AC lines"],
  ["EN 13348", "Europe", "Copper tube for medical gases and vacuum", "Hospital medical gas pipelines", "mm", "Strictest: residual carbon within 0.20 mg/dm²", "Specified by medical gas projects"],
  ["JIS H3300", "Japan", "Copper and copper alloy seamless pipes and tubes", "Japanese-specification projects and OEMs", "mm", "–", "Does not replace the BIS licence to IS 10773 for AC tube"],
];

const JOBS = [
  ["AC and refrigeration in India", "IS 10773, with the ISI mark", <Link key="h" to="/hvac-refrigeration" className={LINK}>HVAC and Refrigeration</Link>],
  ["AC and refrigeration on US-specification projects", "ASTM B280", <Link key="h" to="/hvac-refrigeration" className={LINK}>HVAC and Refrigeration</Link>],
  ["Refrigerant lines on EN-specification projects", "EN 12735-1", <Link key="h" to="/hvac-refrigeration" className={LINK}>HVAC and Refrigeration</Link>],
  ["Plumbing, potable water, gas and heating", "EN 1057", <Link key="p" to="/plumbing-water-supply" className={LINK}>Plumbing and Water Supply</Link>],
  ["Medical gas and vacuum", "EN 13348", <Link key="m" to="/medical-gas" className={LINK}>Medical Gas</Link>],
];

const MAKE = [
  ["IS 10773", "AC and refrigeration tube, under BIS licence", <Link key="c" to="/certifications" className={LINK}>Certifications</Link>],
  ["ASTM B280", "Refrigeration-grade tube, internally cleaned, degreased and sealed with plastic end caps", <Link key="s" to="/straight-copper-tubes" className={LINK}>Straight copper tubes</Link>],
  ["EN 1057 / BS EN 1057", "Plumbing, water and gas tube", <Link key="p" to="/plumbing-water-supply" className={LINK}>Plumbing and Water Supply</Link>],
  ["BS EN 13348", "Medical gas tube in Half Hard (R250) temper, internally cleaned and capped", <Link key="m" to="/medical-gas" className={LINK}>Medical Gas</Link>],
];

// From the BIS guidelines for implementing IS 10773:2025 (Central Marks
// Department-2, ref. CMD-2/16:10773, 13 March 2026). Only the changes listed there.
const IS_10773_2025 = [
  ["Tube types", "Inner groove (fin) tubes are now covered, along with seamless smooth tubes"],
  ["Copper grades", "Three grades, Cu-OF, Cu-DLP and Cu-DHP, replace the earlier Grade 1 and Grade 2"],
  ["Supply conditions", "Hard drawn is added to soft annealed, light annealed and light drawn"],
  ["Tolerances", "The standard now has its own tables for wall thickness, outside diameter and length. Earlier it referred to IS 5493"],
  ["Eddy current test", "Tubes too large for this test (OD above 50 mm) are tested by hydrostatic or pneumatic test"],
  ["Pressure tests", "Hydrostatic and pneumatic tests are done on one sample from each lot, instead of every tube"],
  ["Embrittlement test", "The hydrogen embrittlement test applies only to Cu-OF grade tubes"],
  ["Marking", "The type of tube is added to the marking"],
];

export default function CopperTubeStandards() {
  return (
    <div style={{ background: "#ffffff", minHeight: "100vh", fontFamily: "var(--font-albert)" }}>
      <SpecHero
        eyebrow="Parasmani Reference"
        titleMobile="Copper Tube Standards Compared."
        titleDesktop={<>Copper Tube <br /> Standards Compared.</>}
        intro={INTRO}
      />

      <SpecTableSection
        eyebrow="At a glance"
        title="Copper Tube Standards Side by Side"
        intro="These standards overlap in chemistry. They differ in what they guarantee: cleanliness, temper, tolerances and testing. That is why the right one depends on the application."
        caption="Copper tube standards compared by region, scope, use, sizes, internal cleanliness and status in India"
        columns={["Standard", "Region", "Covers", "Used for", "Sizes in", "Internal cleanliness", "In India"]}
        rows={STANDARDS}
        minWidth={1000}
        footnote="A dash means this page does not state it; check the standard itself."
      >
        <p className="text-xs sm:text-[13px] text-[#646C88] mt-4 font-albert">
          More detail:{" "}
          <Link to="/blog/astm-b280-vs-en-12735-vs-en-1057-vs-en-13348-and-jis-h3300-which-copper-tube-standard-actually-matters" className={LINK}>
            which copper tube standard actually matters
          </Link>{" "}
          and{" "}
          <Link to="/blog/bis-certification-for-hvac-copper-tubes-what-is-10773-and-the-isi-mark-really-mean" className={LINK}>
            what IS 10773 and the ISI mark mean
          </Link>
          .
        </p>
      </SpecTableSection>

      <SpecTableSection
        tint
        eyebrow="Choosing"
        title="Which Standard for Which Job"
        intro="Quote the one standard the application lives under. Using a water and gas standard for a refrigerant line, or the reverse, is one of the quickest ways to a specification error."
        caption="Which copper tube standard to specify for each application"
        columns={["Application", "Standard to specify", "Our page"]}
        rows={JOBS}
        minWidth={560}
      />

      <SpecTableSection
        eyebrow="IS 10773 update"
        title="What Changed in the 2025 Revision of IS 10773"
        intro="IS 10773:2025 is the current edition and replaces IS 10773:1995. BIS guidelines of March 2026 set 28 May 2026 as the last date for licence holders to move to it. If your specification still quotes the 1995 edition, update it."
        caption="Main changes in IS 10773:2025 compared with IS 10773:1995"
        columns={["Item", "What changed in IS 10773:2025"]}
        rows={IS_10773_2025}
        minWidth={460}
        footnote="A summary of the changes listed by BIS, not a replacement for the standard."
      >
        <p className="text-xs sm:text-[13px] text-[#646C88] mt-4 font-albert">
          Source:{" "}
          <a
            href="https://www.services.bis.gov.in/php/BIS_2.0/bisconnect/knowyourstandards/Indian_standards/isdetails/NjU3MDU="
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            IS 10773:2025 on the BIS website
          </a>{" "}
          and BIS implementation guidelines dated 13 March 2026.
        </p>
      </SpecTableSection>

      <SpecTableSection
        tint
        eyebrow="Parasmani"
        title="What Parasmani Makes To"
        intro="Our plant in Umbergaon, Gujarat makes copper tube to these standards, backed by BIS and ISO certification and a batch-specific Mill Test Certificate on request."
        caption="Standards Parasmani copper tubes are made to"
        columns={["Standard", "What we make", "More"]}
        rows={MAKE}
        minWidth={560}
      />

      <SpecFAQSection faqs={FAQ_DATA} />
      <SpecCTA />
    </div>
  );
}
