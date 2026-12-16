import { Link } from "react-router-dom";

// Same call-out as the bottom of the product pages (products/StraightCopperTube.jsx),
// without the product photo.
export default function SpecCTA() {
  return (
    <section className="bg-[#FBFBFB] py-12 lg:py-20">
      <div className="max-w-[1140px] mx-auto px-6 md:px-12 text-center lg:text-left">
        <span className="eyebrow-2 text-[#C43A26] tracking-[0.3em] uppercase block mb-1 font-albert">GET STARTED</span>
        <h2 className="h2 tracking-tight text-[#272727] leading-tight mb-4">The Right Tube for Your Upcoming Project.</h2>
        <p className="p2 text-[#454545]/80 max-w-3xl mx-auto lg:mx-0 mb-8 font-albert font-extralight">
          Download the full technical brochure, or speak with our team directly for sizing, certifications, pricing, and
          project support.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
          <Link
            to="/contact"
            className="b2 flex items-center justify-center text-[#162046] bg-white border border-[#162046] h-[54px] px-6 rounded-full font-medium w-full sm:w-[280px] whitespace-nowrap transition-colors hover:bg-[#162046]/5"
          >
            Enquire Now
          </Link>
          <Link
            to="/downloads?category=Brochures"
            className="b2 flex items-center justify-center h-[54px] px-6 rounded-full shadow-sm font-medium w-full sm:w-[280px] whitespace-nowrap bg-[#19234D] text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            Download Brochure
          </Link>
        </div>
      </div>
    </section>
  );
}
