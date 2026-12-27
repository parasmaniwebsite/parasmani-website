import FlipCard from "../../../components/FlipCard";
import ASTM from "../../../assets/about/qualityAssurance/astm.webp";
import JIS from "../../../assets/about/qualityAssurance/JIS.webp";
import CEN from "../../../assets/about/qualityAssurance/CEN.webp";
import BSI from "../../../assets/about/qualityAssurance/BSI.webp";
import ISI from "../../../assets/about/qualityAssurance/ISI.webp";
import ASME from "../../../assets/about/qualityAssurance/ASME.webp"

export default function ComplianceSection() {
  const complianceData = [
    { title: "ASTM B68", subtitle: "Bright Annealed Copper Tubes", logo: ASTM, name: "ASTM" },
    { title: "ASTM B75", subtitle: "General Engineering Tubes", logo: ASTM, name: "ASTM" },
    { title: "ASTM B88", subtitle: "Water & Plumbing Tubes", logo: ASTM, name: "ASTM" },
    { title: "ASTM B280", subtitle: "Air Conditioning & Refrigeration", logo: ASTM, name: "ASTM" },
    { title: "JIS H 3300", subtitle: "Copper & Alloy Seamless Tubes", logo: JIS, name: "JIS" },
    { title: "EN 12735", subtitle: "HVAC/R", logo: CEN, name: "CEN" },
    { title: "EN 1254-1", subtitle: "Copper Capillary Fittings", logo: CEN, name: "CEN" },
    { title: "ASME B16.22", subtitle: "Wrought Copper Fittings", logo: ASME, name: "ASME" },
    { title: "BS EN 1057", subtitle: "Plumbing, Heating & Gas Systems", logo: BSI, name: "BSI" },
    { title: "IS 10773", subtitle: "ACR Copper Tubes", logo: ISI, name: "ISI" },
    { title: "BS EN 13348", subtitle: "Medical Gases & Vacuum", logo: BSI, name: "BSI" },
  ];

  return (
    <section className="w-full bg-[#FFFFFF] pt-20 pb-24 px-6 md:px-12 lg:px-16 select-none font-albert">
      
      {/* Header Block */}
      <div className="max-w-7xl mx-auto text-center mb-14">
        <span className="eyebrow-2 text-[#C43A26] font-albert tracking-[0.3em] uppercase block mb-4">
          COMPLIANCE
        </span>
        <h2 className="h2 text-[#272727] tracking-tight leading-tight">
          Built to Every Major Standard
        </h2>
      </div>

      {/* Grid Canvas */}
      <div 
        className="max-w-[1320px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-6"
      >
        {complianceData.map((item) => (
          <FlipCard key={item.title} {...item} />
        ))}
      </div>
    </section>
  );
}
