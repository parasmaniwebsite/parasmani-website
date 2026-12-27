import { Link } from "react-router-dom";
import SpecHero from "./specPages/SpecHero";
import SpecTableSection from "./specPages/SpecTableSection";
import SpecFAQSection from "./specPages/SpecFAQSection";
import SpecCTA from "./specPages/SpecCTA";
import { INCH_ROWS, METRIC_ROWS, PRESSURE_ROWS } from "./sizeChart/sizeChartData";
import { FAQ_DATA } from "./sizeChart/faqData";

const INTRO =
  "Copper tube sizes in inch and mm, with wall thickness, inside diameter, weight per metre and working pressure. Made from 6 mm to 130 mm OD under BIS licence to IS 10773.";

// Refrigerant pressure levels as described in the blog post on pressure ratings.
const REFRIGERANTS = [
  ["R22", "Lower", "A1", "Older refrigerant. A tube sized for R22 may not have enough wall once the system moves to a higher-pressure refrigerant."],
  ["R410A", "Higher than R22", "A1", "Needs a wall rated for the higher working pressure. Matters more as the diameter gets larger."],
  ["R32", "Broadly similar to R410A, slightly above", "A2L", "Wall choice follows R410A practice. It is mildly flammable, so tube and joint integrity matter even more."],
  ["R454B", "Comparable to R410A", "A2L", "A2L replacement for R410A at comparable pressures, so the wall logic tracks R410A and R32."],
  ["R290 (propane)", "Often lower operating pressure", "A3", "Flammable, so a leak-tight, well-made tube is a safety requirement rather than a preference."],
];

export default function CopperTubeSizeChart() {
  return (
    <div style={{ background: "#ffffff", minHeight: "100vh", fontFamily: "var(--font-albert)" }}>
      <SpecHero
        eyebrow="Parasmani Reference"
        titleMobile="Copper Tube Size Chart."
        titleDesktop={<>Copper Tube <br /> Size Chart.</>}
        intro={INTRO}
      />

      <SpecTableSection
        eyebrow="Sizes"
        title="Copper Tube Sizes, Wall Thickness and Weight"
        intro="The inch and metric sizes in our data sheets, with the walls they are made in. Inside diameter is the outside diameter minus twice the wall. For any other size, use the weight calculator."
        caption="Copper tube sizes by outside diameter and wall thickness, with inside diameter and weight per metre"
        columns={["Size", "OD (mm)", "Wall (mm)", "Gauge", "ID (mm)", "Weight (kg/m)"]}
        rows={[...INCH_ROWS, ...METRIC_ROWS].map((r) => [
          r.size,
          r.od.toFixed(2),
          r.wall.toFixed(2),
          r.swg ? `${r.swg} SWG` : "–",
          r.id.toFixed(2),
          r.kgPerM.toFixed(3),
        ])}
        footnote="Weights are theoretical, in kg per metre, based on copper density 8.94 g/cm³. Actual weight varies within the tolerance of the standard the tube is made to. Gauge is the nearest SWG."
      >
        <p className="p2 font-albert text-[#4B5563] mt-6 max-w-[760px]">
          Need a weight for a full job? Use the{" "}
          <Link to="/weight-calculator" className="text-[#C68345] underline underline-offset-2 hover:text-[#19234D]">
            copper pipe weight calculator
          </Link>
          .
        </p>
      </SpecTableSection>

      <SpecTableSection
        tint
        eyebrow="Pressure"
        title="Working Pressure by Size and Temper"
        intro="Maximum working and bursting pressure from our HVAC/R data sheet, in MPa, for hard drawn straight lengths and soft annealed coils. 1 MPa is 10 bar. It uses the modified Barlow formula, the same as our pressure calculator."
        caption="Maximum working pressure and bursting pressure in MPa by outside diameter, wall thickness and temper"
        columns={["Size", "Wall (mm)", "Temper", "Made for", "Max working (MPa)", "Bursting (MPa)"]}
        rows={PRESSURE_ROWS.map((r) => [
          r.size,
          r.wall.toFixed(2),
          r.temper,
          r.made,
          r.workingMpa.toFixed(2),
          r.burstMpa.toFixed(2),
        ])}
        footnote="Working pressure is burst pressure divided by a safety factor of 3 for soft annealed and 2 for hard drawn. Values are calculated for reference. For design, follow the equipment maker's data and the code your project is built to."
      >
        <p className="p2 font-albert text-[#4B5563] mt-6 max-w-[760px]">
          Check any other size with the{" "}
          <Link to="/pressure-calculator" className="text-[#C68345] underline underline-offset-2 hover:text-[#19234D]">
            copper tube pressure calculator
          </Link>
          .
        </p>
      </SpecTableSection>

      <SpecTableSection
        eyebrow="Refrigerants"
        title="Choosing Wall Thickness by Refrigerant"
        intro="The refrigerant sets the working pressure the tube must be designed safely above. Newer refrigerants do not all push on the wall the same way."
        caption="Refrigerant working pressure level, safety class and what it means for the tube wall"
        columns={["Refrigerant", "Working pressure", "Safety class", "What it means for the tube"]}
        rows={REFRIGERANTS}
        minWidth={760}
        footnote="Safety class is the ASHRAE class: A1 non-flammable, A2L mildly flammable, A3 flammable."
      >
        <p className="p2 font-albert text-[#4B5563] mt-6 max-w-[760px]">
          For how to match a wall to a refrigerant, read our guide to{" "}
          <Link
            to="/blog/copper-tube-pressure-ratings-choosing-wall-thickness-for-r32-r410a-r454b-and-r290"
            className="text-[#C68345] underline underline-offset-2 hover:text-[#19234D]"
          >
            copper tube pressure ratings for R32, R410A, R454B and R290
          </Link>
          . Our{" "}
          <Link to="/straight-copper-tubes" className="text-[#C68345] underline underline-offset-2 hover:text-[#19234D]">
            straight copper tubes
          </Link>{" "}
          and{" "}
          <Link to="/pancake-copper-coil" className="text-[#C68345] underline underline-offset-2 hover:text-[#19234D]">
            pancake coils
          </Link>{" "}
          are made in these sizes.
        </p>
      </SpecTableSection>

      <SpecFAQSection faqs={FAQ_DATA} />
      <SpecCTA />
    </div>
  );
}
