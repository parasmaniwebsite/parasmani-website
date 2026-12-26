import { Link } from "react-router-dom";
import heroImg from "../../assets/products/pancake/heroImg.webp";
import dataSheetPdf from "../../assets/downloads/Spec-Sheets/PTP-K-Series-HVAC-R-Copper-Tubes-TDS.pdf";
import parasmaniSheetPdf from "../../assets/downloads/Spec-Sheets/Parasmani-HVAC-R-Copper-Tubes-TDS.pdf";
import AvailableBrands from "../../components/AvailableBrands";
import ProductHeroActions from "../../components/ProductHeroActions";
import SpecTableSection from "../specPages/SpecTableSection";
import SpecFAQSection from "../specPages/SpecFAQSection";
import SpecCTA from "../specPages/SpecCTA";
import { FAQ_DATA } from "./vrfCopperTubes/faqData";
import { GLANCE, HARD_SIZES, SOFT_SIZES, TEMPERS, TESTS, TOLERANCES } from "./vrfCopperTubes/vrfData";

const LINK = "text-[#B65233] underline underline-offset-2 hover:text-[#19234D]";
const NOTE = "text-xs sm:text-[13px] text-[#646C88] mt-4 font-albert";

const MARKING = "PARASMANI or PTP K-SERIES · IS 10773 · Cu-DHP · HARD DRAWN · 12.70 mm × 0.80 mm · PT120875";

export default function VrfCopperTubes() {
  return (
    <div className="w-full bg-white font-albert text-[#272727] overflow-x-clip antialiased">
      {/* Hero: same layout as the other product pages (PancakeCoil.jsx). */}
      <section className="w-full bg-white overflow-hidden select-none">
        <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 lg:px-20 py-12 sm:py-16 lg:py-0 grid grid-cols-1 lg:grid-cols-12 items-center h-auto lg:h-[516px] relative gap-10 lg:gap-0">
          <div className="w-full lg:col-span-6 z-10 text-center lg:text-left flex flex-col items-center lg:items-start justify-center h-auto lg:h-full">
            <span className="eyebrow-1 text-[#C43A26] tracking-[0.15em] uppercase block mb-3">Parasmani and PTP K-Series</span>
            <h1 className="h1 tracking-tight text-[#231F20] leading-[1.15] mb-4">VRF Copper Tubes and Coils</h1>
            <p className="p1 text-[#545454] leading-relaxed mb-8 max-w-xl">
              Seamless copper tube made for VRF and VRV refrigerant lines. Hard straight lengths for mains, soft coils
              for branches. Cleaned inside, sealed at both ends and traceable by lot number.
            </p>
            <ProductHeroActions />
          </div>
          <div className="relative lg:absolute w-full lg:w-1/2 flex items-center justify-center lg:justify-end select-none h-auto lg:h-full right-0 lg:right-24 mt-6 lg:mt-0 lg:col-span-6">
            <div className="relative w-full max-w-[520px] sm:max-w-[650px] lg:max-w-[800px] flex items-center justify-center lg:justify-end ml-auto">
              <img
                src={heroImg}
                fetchPriority="high"
                width={1094}
                height={1331}
                alt="Soft annealed pancake copper coil with sealed ends"
                className="w-full h-auto max-h-[300px] sm:max-h-[350px] lg:max-h-[480px] object-contain lg:object-right"
              />
            </div>
          </div>
        </div>
      </section>

      <AvailableBrands description="Both brands use the same VRF tube, with the same sizes, wall thickness, tests and documents. Only the name on the tube is different. Some projects and cities approve Parasmani, others PTP K-Series, so choose the brand approved for your project." />

      <SpecTableSection
        eyebrow="At a glance"
        title="Copper Tube Made for VRF"
        intro="A VRF system has long pipe runs and many brazed joints, so one weak tube affects the whole building. Parasmani and PTP K-Series tubes are made for this work."
        caption="VRF copper tube key facts"
        columns={["Detail", "Parasmani and PTP K-Series"]}
        rows={GLANCE}
        minWidth={320}
      >
        <p className={NOTE}>
          Full details are in the data sheets:{" "}
          <a href={parasmaniSheetPdf} download="Parasmani-HVAC-R-Copper-Tubes-TDS.pdf" className={LINK}>
            Parasmani (PDF)
          </a>{" "}
          and{" "}
          <a href={dataSheetPdf} download="PTP-K-Series-HVAC-R-Copper-Tubes-TDS.pdf" className={LINK}>
            PTP K-Series (PDF)
          </a>
          .
        </p>
      </SpecTableSection>

      <SpecTableSection
        eyebrow="Straight lengths"
        title="VRF Copper Pipe Sizes, Hard Drawn"
        intro="Standard 3 m pipes to JIS H 3300, for mains, risers and headers."
        caption="Hard drawn VRF copper pipe sizes with wall thickness, weight and pressure"
        columns={["Size", "OD (mm)", "Wall (mm)", "kg per metre", "kg per 3 m pipe", "Max working pressure (MPa)", "Bursting pressure (MPa)"]}
        rows={HARD_SIZES}
        minWidth={820}
        footnote="Calculated for hard drawn tube, with a safety factor of 2. Brazing softens the tube at the joint, so always check the equipment maker's pipe table. 1 MPa = 145 psi."
      />

      <SpecTableSection
        tint
        eyebrow="Coils"
        title="VRF Copper Coil Sizes, Soft Annealed"
        intro="Standard 15.24 m coils to JIS H 3300, for branch lines to indoor units."
        caption="Soft annealed VRF copper coil sizes with wall thickness, weight and pressure"
        columns={["Size", "OD (mm)", "Wall (mm)", "kg per metre", "kg per coil", "Max working pressure (MPa)", "Bursting pressure (MPa)"]}
        rows={SOFT_SIZES}
        minWidth={820}
        footnote="Calculated for soft annealed tube, with a safety factor of 3. 1 MPa = 145 psi."
      >
        <p className={NOTE}>
          For other sizes, use the{" "}
          <Link to="/weight-calculator" className={LINK}>
            weight calculator
          </Link>{" "}
          and the{" "}
          <Link to="/pressure-calculator" className={LINK}>
            pressure calculator
          </Link>
          , or ask us. We also make project sizes.
        </p>
      </SpecTableSection>

      <SpecTableSection
        eyebrow="Choosing"
        title="Hard Tube or Soft Coil"
        intro="Follow the equipment maker's installation manual first. It lists the diameter, minimum wall and temper for each pipe size."
        caption="Which copper tube temper to use in each part of a VRF system"
        columns={["Part of the system", "Usual choice", "Why"]}
        rows={TEMPERS}
        minWidth={620}
      >
        <p className={NOTE}>
          Read more:{" "}
          <Link to="/blog/how-to-choose-copper-tubes-for-vrv-vrf-systems-7-things-to-check" className={LINK}>
            7 things to check before buying VRF copper
          </Link>{" "}
          and{" "}
          <Link to="/blog/designing-reliable-vrf-and-vrv-refrigerant-piping-systems" className={LINK}>
            designing reliable VRF piping
          </Link>
          .
        </p>
      </SpecTableSection>

      <SpecTableSection
        tint
        eyebrow="Accuracy"
        title="Size Tolerances"
        intro="VRF branch kits and brazed joints need an accurate outside diameter. These are the limits for the common VRF sizes."
        caption="Tolerances on mean outside diameter and mean wall thickness"
        columns={["Outside diameter", "On OD (mm)", "On wall over 0.60 to 0.90 mm", "On wall over 0.90 to 1.5 mm"]}
        rows={TOLERANCES}
        minWidth={680}
        footnote="As specified in IS 10773. The data sheets have the full range."
      />

      <section className="w-full py-15 md:py-24 bg-white">
        <div className="max-w-[1140px] mx-auto px-6 md:px-12 grid gap-12 lg:grid-cols-2">
          <div>
            <span className="eyebrow-2 tracking-[0.3em] uppercase block text-[#C43A26] mb-1">Testing</span>
            <h2 className="h2 tracking-tight text-[#272727] mb-4">Nine Tests on Every Lot</h2>
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {TESTS.map((test) => (
                <li key={test} className="p2 border-b border-[#EAEAEA] py-3 text-[#4B5563]">
                  {test}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <span className="eyebrow-2 tracking-[0.3em] uppercase block text-[#C43A26] mb-1">Traceability</span>
            <h2 className="h2 tracking-tight text-[#272727] mb-4">How to Read the Marking</h2>
            <p className="p2 text-[#4B5563]">
              Every tube has a permanent marking and two Parasmani authentication holograms. Example:
            </p>
            <p className="my-5 rounded-2xl bg-[#19234D] px-5 py-4 text-[14px] leading-relaxed tracking-wide text-white">
              {MARKING}
            </p>
            <p className="p2 text-[#4B5563]">
              In order: brand, standard, grade, temper, size and lot number. The lot number matches the test certificate
              sent with your order. See our{" "}
              <Link to="/certifications" className={LINK}>
                certifications
              </Link>{" "}
              and{" "}
              <Link to="/downloads?category=Approvals" className={LINK}>
                approvals
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <SpecFAQSection faqs={FAQ_DATA} />
      <SpecCTA />
    </div>
  );
}
