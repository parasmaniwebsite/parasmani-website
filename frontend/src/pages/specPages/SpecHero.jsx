import heroMobileImg from "../../assets/tools/weightCalHero-png.webp";
import heroImg from "../../assets/tools/weightCalHero-jpeg.webp";

/**
 * Page hero for the reference pages (size chart, standards). Same banner as the
 * Weight Calculator: stacked on mobile, image behind the text from md up. The
 * mobile block holds the page's one h1; the desktop one is an h2 with the .h1
 * look, as on the Weight Calculator.
 */
export default function SpecHero({ eyebrow, titleMobile, titleDesktop, intro }) {
  return (
    <>
      <div className="md:hidden">
        <div className="relative w-full h-[190px]">
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/10 to-transparent z-10" />
          <img src={heroMobileImg} alt="" aria-hidden="true" className="w-full h-full object-cover object-right" />
        </div>
        <div className="px-5 pt-5 pb-8 text-center">
          <span className="eyebrow-1 block font-albert uppercase tracking-[0.15em] text-[#C43A26] mb-2">
            {eyebrow}
          </span>
          <h1 className="h1 text-[#18234D] tracking-tight mb-4">{titleMobile}</h1>
          <p className="p1 text-[#19234D] font-light leading-5 max-w-[390px] mx-auto opacity-95 font-albert">
            {intro}
          </p>
        </div>
      </div>

      <section
        className="relative w-full hidden md:flex md:h-[320px] items-center overflow-hidden"
        style={{ backgroundImage: `url('${heroImg}')`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-12 lg:px-16 relative z-10">
          <div className="max-w-xl text-left">
            <span className="eyebrow-1 block font-albert uppercase tracking-[0.15em] text-[#C43A26] mb-2">
              {eyebrow}
            </span>
            <h2 className="h1 text-[#18234D] tracking-tight mb-4">{titleDesktop}</h2>
            <p className="p1 text-[#19234D] font-light leading-5 max-w-[340px] md:max-w-[480px] opacity-95 font-albert">
              {intro}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
