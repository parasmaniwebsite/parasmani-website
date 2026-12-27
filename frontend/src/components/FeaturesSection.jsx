import precisionImg from "../assets/homePage/precision-engineering.webp";
import complianceImg from "../assets/homePage/standards-compliance.webp";
import supplyChainImg from "../assets/homePage/india-map.webp";
import solutionsImg from "../assets/homePage/application-icons.webp";

const FEATURES = [
  {
    id: "01",
    title: "Precision Engineering & Quality Assurance",
    desc: "Tight tolerances, consistent wall thickness, and rigorous quality checks across every batch.",
    image: precisionImg,
  },
  {
    id: "02",
    title: "Global Standards Compliance",
    desc: "Adherence to JIS H 3300, ASTM, IS, EN 1057 and BS EN 13348 specifications.",
    image: complianceImg,
  },
  {
    id: "03",
    title: "Reliable Supply Chain",
    desc: "Ready stock maintained at our facility with pan-India dispatch capability.",
    image: supplyChainImg,
  },
  {
    id: "04",
    title: "Application-Specific Solutions",
    desc: "Built for every application. Compliant with every relevant standard.",
    image: solutionsImg,
  },
];

const FeaturesSection = () => (
  <section className="bg-white py-24 px-6 relative w-full overflow-x-clip">
    <div className="max-w-7xl mx-auto relative">
      {/* STICKY HEADER */}
      <div className="sticky top-[64px] bg-white z-30 py-8 text-center">
        <h2 className="h2 text-[#272727] tracking-tight mb-3">What Sets Us Apart</h2>
        <p className="p2 font-albert text-[#454545] max-w-[750px] mx-auto leading-[1.7]">
          Four pillars behind Parasmani's manufacturing standards, built on over 3 decades of
          expertise in copper tube making.
        </p>
      </div>

      {/* CARDS LIST */}
      <div className="relative flex flex-col items-center w-full mt-6 md:mt-12 gap-14 md:gap-20 z-10">
        {FEATURES.map((item) => (
          <div key={item.id} className="w-full bg-white flex flex-col items-center max-w-5xl">
            <div className="w-full aspect-[2.3/1] md:aspect-[3.2/1] flex items-center justify-center overflow-hidden bg-white rounded-[160px] md:rounded-[240px] mb-6 md:mb-8">
              <img
                src={item.image}
                loading="lazy"
                alt={item.title}
                className="w-full h-full object-contain select-none pointer-events-none"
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
                <p className="p2 font-albert text-[#454545] leading-[1.7] max-w-[650px]">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default FeaturesSection;
