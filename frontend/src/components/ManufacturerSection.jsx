import { Link } from "react-router-dom";
import SupplyMap from "./supplyMap/SupplyMap";

/**
 * One home page section saying what Parasmani makes, where, to what standards
 * and which parts of India it supplies, with links to the product, industry
 * and region pages. It gives Google and AI tools plain text for "copper tube
 * manufacturer in India". The text sits beside the supply map and its list.
 */
const LINK = "text-[#C68345] underline underline-offset-2 hover:text-[#19234D]";

export default function ManufacturerSection() {
  return (
    <section className="w-full py-15 md:py-24 bg-white">
      <div className="max-w-[1140px] mx-auto px-6 md:px-12">
        <SupplyMap>
          <span className="eyebrow-2 tracking-[0.3em] uppercase block font-albert text-[#C43A26] mb-1">
            Made in India
          </span>
          <h2 className="h2 tracking-tight text-[#272727] mb-6">
            Copper Tube Manufacturer in Umbergaon, Gujarat
          </h2>
          <div className="space-y-4 p2 font-albert text-[#454545] leading-[1.7]">
            <p>
              Parasmani manufactures{" "}
              <Link to="/straight-copper-tubes" className={LINK}>seamless straight copper tubes</Link>,{" "}
              <Link to="/pancake-copper-coil" className={LINK}>pancake copper coils</Link> and{" "}
              <Link to="/copper-fittings" className={LINK}>copper fittings</Link> at its own plant in
              GIDC Umbergaon, Gujarat, with copper tube manufacturing expertise since 1989. Tubes are
              made from 6 mm to 130 mm OD and 0.70 mm to 3.25 mm wall, under BIS licence to IS 10773
              and ISO 9001, ISO 14001 and ISO 45001 certification.
            </p>
            <p>
              They go into <Link to="/hvac-refrigeration" className={LINK}>HVAC and refrigeration</Link>,{" "}
              <Link to="/medical-gas" className={LINK}>medical gas pipelines</Link>,{" "}
              <Link to="/plumbing-water-supply" className={LINK}>plumbing</Link> and industrial
              projects. We supply direct from the factory to all 28 states and 8 union territories,
              with dispatch in 7 to 10 days, and{" "}
              <Link to="/copper-tubes-export" className={LINK}>export</Link> to buyers abroad.
            </p>
          </div>
        </SupplyMap>
      </div>
    </section>
  );
}
