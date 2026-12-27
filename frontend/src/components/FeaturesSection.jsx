import plant from "../assets/homePage/own-plant.webp";
import plantSmall from "../assets/homePage/own-plant-800.webp";
import checks from "../assets/homePage/nine-checks.webp";
import checksSmall from "../assets/homePage/nine-checks-800.webp";
import marked from "../assets/homePage/marked-tubes.webp";
import markedSmall from "../assets/homePage/marked-tubes-800.webp";
import stock from "../assets/homePage/ready-to-leave.webp";
import stockSmall from "../assets/homePage/ready-to-leave-800.webp";

/* The photos are cut from ones used elsewhere on the site (About, Quality and
   the straight tube page), so every picture here is our own plant or product. */
const FEATURES = [
  {
    id: "01",
    title: "Made in Our Own Plant",
    desc: "Casting, extrusion, drawing, annealing and packing all happen in our Umbergaon plant, which can make over 300 tonnes a month.",
    image: plant,
    small: plantSmall,
    alt: "Two Parasmani operators running a copper tube straightening machine",
  },
  {
    id: "02",
    title: "Nine Quality Checks",
    desc: "Copper tube goes through a nine step quality plan, including eddy current, pressure and cleanliness tests.",
    image: checks,
    small: checksSmall,
    alt: "Copper tube in the Parasmani hydrostatic pressure tester",
  },
  {
    id: "03",
    title: "Made to World Standards",
    desc: "ASTM, EN, JIS and IS. Size and batch number are printed on the tube, and mill test certificates are available.",
    image: marked,
    small: markedSmall,
    alt: "Straight copper tubes with the Parasmani brand and size printed along them",
  },
  {
    id: "04",
    title: "Direct From the Factory",
    desc: "Standard sizes leave in 7 to 10 days and custom sizes in 15 working days, to every state in India.",
    image: stock,
    small: stockSmall,
    alt: "Copper tube bundles wrapped and ready for dispatch at the Parasmani plant",
  },
];

const FeaturesSection = () => (
  <section className="bg-white py-24 px-6 relative w-full overflow-x-clip">
    <div className="max-w-7xl mx-auto relative">
      {/* STICKY HEADER */}
      <div className="sticky top-[64px] bg-white z-30 py-8 text-center">
        <h2 className="h2 text-[#272727] tracking-tight mb-3">What Sets Us Apart</h2>
        <p className="p2 font-albert text-[#454545] max-w-[750px] mx-auto leading-[1.7]">
          Four reasons buyers choose Parasmani, with copper tube expertise since 1989.
        </p>
      </div>

      {/* CARDS LIST */}
      <div className="relative flex flex-col items-center w-full mt-6 md:mt-12 gap-14 md:gap-20 z-10">
        {FEATURES.map((item) => (
          <div key={item.id} className="w-full bg-white flex flex-col items-center max-w-5xl">
            <div className="w-full aspect-[2.3/1] md:aspect-[3/1] overflow-hidden bg-white rounded-full border border-[#C68345]/60 mb-6 md:mb-8">
              <img
                src={item.image}
                srcSet={`${item.small} 800w, ${item.image} 1400w`}
                sizes="(min-width: 1072px) 1024px, 100vw"
                loading="lazy"
                alt={item.alt}
                className="w-full h-full object-cover select-none pointer-events-none"
              />
            </div>

            <div className="w-full flex flex-row items-center justify-start gap-5 md:gap-30 px-1 md:px-16">
              <span className="font-obviously font-medium text-[52px] md:text-[110px] md:w-[185px] text-[#ECEFF3] select-none leading-none shrink-0 tracking-tighter">
                {item.id}
              </span>
              <div className="flex flex-col text-left justify-center pt-2">
                <h3 className="font-obviously text-[20px] md:text-[26px] text-[#272727] mb-2 font-normal leading-tight">
                  {item.title}
                </h3>
                <p className="p2 font-albert text-[#454545] leading-[1.7] max-w-[600px]">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default FeaturesSection;
