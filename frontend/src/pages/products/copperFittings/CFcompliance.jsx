import FlipCard from "../../../components/FlipCard";
import ASME from "../../../assets/about/qualityAssurance/ASME.webp";
import JIS from "../../../assets/about/qualityAssurance/JIS.webp";
import CEN from "../../../assets/about/qualityAssurance/CEN.webp";

export default function ComplianceSection() {
  const complianceData = [
    {
      title: "ASME B16.22",
      subtitle: "Wrought Fittings — HVAC, Plumbing & Medical Gas",
      logo: ASME,
      name: "ASME",
    },
    {
      title: "EN 1254-1",
      subtitle: "Copper Capillary Solder Fittings",
      logo: CEN,
      name: "CEN",
    },
    {
      title: "JIS H 3401",
      subtitle: "Wrought Copper Pipe Fittings",
      logo: JIS,
      name: "JIS",
    },
  ];

  return (
    <section className="w-full bg-[#FFFFFF] pt-20 pb-24 px-6 md:px-12 lg:px-16 select-none font-albert">
      {/* Header Block */}
      <div className="max-w-7xl mx-auto text-center mb-14">
        <span className="eyebrow-2 text-[#C43A26] tracking-[0.3em] uppercase block mb-3 font-albert">
          COMPLIANCE
        </span>
        <h2 className="h2 tracking-tight text-[#272727] leading-tight mb-4">
          Built to Every Major Standard
        </h2>
      </div>

      {/* Grid Canvas */}
      <div className="max-w-[1000px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-6 justify-items-center">
        {complianceData.map((item) => (
          <FlipCard key={item.title} {...item} className="w-full max-w-[320px]" />
        ))}
      </div>
    </section>
  );
}