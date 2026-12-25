import { Link } from "react-router-dom";
import SupplyMap from "./supplyMap/SupplyMap";

/**
 * Short factual block on the home page saying what Parasmani makes, where and
 * to what standards, with links to the product and industry pages (the
 * region pages are linked from the supply map in the same section). It gives
 * Google and AI tools plain text for "copper tube manufacturer in India".
 * Header styling follows the site's FAQ and section headers.
 */
const LINK = "text-[#9A5B2B] underline underline-offset-2 hover:text-[#19234D]";

export default function ManufacturerSection() {
  return (
    <section className="w-full py-15 md:py-24 bg-white">
      <div className="max-w-[1140px] mx-auto px-6 md:px-12">
        <div className="text-left mb-8 md:mb-10">
          <span className="eyebrow-2 tracking-[0.3em] uppercase block font-albert text-[#C43A26] mb-1">
            Made in India
          </span>
          <h2 className="h2 tracking-tight text-[#272727]">
            Copper Tube Manufacturer in Umbergaon, Gujarat
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 p2 font-albert text-[#4B5563] leading-[1.7]">
          <p>
            Parasmani manufactures{" "}
            <Link to="/straight-copper-tubes" className={LINK}>seamless straight copper tubes</Link>,{" "}
            <Link to="/pancake-copper-coil" className={LINK}>pancake copper coils</Link> and{" "}
            <Link to="/copper-fittings" className={LINK}>copper fittings</Link> at its own plant in
            GIDC Umbergaon, Gujarat, with copper tube manufacturing expertise since 1989. Tubes are
            made from 6 mm to 130 mm OD and 0.70 mm to 3.25 mm wall.
          </p>
          <p>
            Production runs under BIS licence to IS 10773 and is certified to ISO 9001, ISO 14001
            and ISO 45001. Our tubes go into{" "}
            <Link to="/hvac-refrigeration" className={LINK}>HVAC and refrigeration</Link>,{" "}
            <Link to="/medical-gas" className={LINK}>medical gas pipelines</Link>,{" "}
            <Link to="/plumbing-water-supply" className={LINK}>plumbing</Link> and industrial
            projects across India, and we also{" "}
            <Link to="/copper-tubes-export" className={LINK}>export</Link> to buyers abroad.
          </p>
        </div>

        <SupplyMap />
      </div>
    </section>
  );
}
