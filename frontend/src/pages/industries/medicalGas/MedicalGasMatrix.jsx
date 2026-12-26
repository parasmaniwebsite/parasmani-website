import React from 'react';
import StressIcon from "../../../assets/industries/medicalGas/stressIcon.webp";
import WavesIcon from "../../../assets/industries/medicalGas/thermalIcon.webp";
import ThermometerIcon from "../../../assets/industries/medicalGas/AbsorbIcon.webp";

// --- Feature Item Sub-Component ---
const FeatureItem = ({ iconSrc, title, description }) => (
  <div className="flex gap-5 items-start">
    <div className="w-16 h-16 rounded-xl bg-[#F6EFE6] flex items-center justify-center shrink-0 p-3">
      <img 
        src={iconSrc} 
        alt={`${title} icon`} 
        className="w-full h-full object-cover"
      />
    </div>
    <div className="space-y-1">
      <h3 className="font-albert text-[14px] font-medium text-[#272727] tracking-tight">{title}</h3>
      <p className="font-albert text-[13px] leading-relaxed text-[#4A4A4A]">{description}</p>
    </div>
  </div>
);

// --- Main Matrix Component ---
export default function MedicalGasMatrix() {
  const features = [
    {
      icon: StressIcon,
      title: "Strong enough for pipelines",
      description: "R250 means a minimum tensile strength of 250 MPa, the standard grade for our medical gas tube."
    },
    {
      icon: WavesIcon,
      title: "Bends on site",
      description: "Half Hard can be bent with a pipe bender, so small changes in direction do not always need a fitting."
    },
    {
      icon: ThermometerIcon,
      title: "Joined by brazing",
      description: "Copper-to-copper joints use CP104 alloy without flux, with nitrogen flowing inside the pipe."
    }
  ];

  // Sizes and bending: NHS HTM 02-01 Part A, pipe tempers for medical gas.
  const tableRows = [
    { property: "Supply", halfHard: "Standard", hard: "On request" },
    { property: "Bending on site", halfHard: "Suitable", hard: "Not suitable" },
    { property: "Minimum tensile strength", halfHard: "250 MPa", hard: "290 MPa" },
    { property: "Sizes listed in HTM 02-01", halfHard: "15 to 54 mm", hard: "35 mm and above" }
  ];

  return (
    <section className="w-full bg-white py-10 lg:py-14 px-6 md:px-12 lg:px-20 flex justify-center select-none">
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        
        {/* Left Side: Content & Feature Lists */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-1">
            <span className="eyebrow-2 font-albert tracking-[0.3em] text-[#C43A26] uppercase block">
              Why Temper Matters In MGPS
            </span>
            <h2 className="h2 text-[#1C1C1C] leading-[1.15] tracking-tight">
              Why <span className="text-[#B65233]">Half Hard</span> is our standard for medical gas.
            </h2>
          </div>

          <p className="p2 font-albert leading-relaxed font-light text-[#4A4A4A]">
            Parasmani MGPS tubes are supplied in Half Hard (R250) as standard, with Hard (R290) on request. Half Hard can be bent on site and suits most hospital pipework. Follow the temper given in your project specification.
          </p>

          <div className="space-y-6 pt-2">
            {features.map((item, idx) => (
              <FeatureItem 
                key={idx} 
                iconSrc={item.icon} 
                title={item.title} 
                description={item.description} 
              />
            ))}
          </div>
        </div>

        {/* Right Side: Showcase Container & Pixel-Perfect Matrix Table Card */}
        <div className="lg:col-span-7 bg-[#111E3D] rounded-[24px] p-6 sm:p-10 lg:p-14 shadow-xl flex flex-col items-center w-full">
          
          {/* Top Pill Tags Block */}
          <div className="flex flex-wrap gap-2.5 justify-center mb-6">
            {["BS EN 13348", "Seamless", "Cu ≥ 99.90%"].map((pill, i) => (
              <span key={i} className="font-albert text-[12px] font-normal text-white px-3.5 py-1.5 border border-white/20 rounded-full bg-white/5 tracking-wide">
                {pill}
              </span>
            ))}
          </div>

          {/* Core Branding Heading Title */}
          <h3 className="font-albert text-[24px] font-light text-white tracking-wide text-center mb-8">
            C12200 DHP — Half Hard and Hard
          </h3>

          {/* Pixel-Perfect Table Matrix Frame matching global styles */}
          <div className="w-full overflow-hidden rounded-[18px] border border-[#E3D7CA] bg-white shadow-md">
            <table className="w-full table-fixed border-collapse">
              <thead>
                {/* Updated font typography tokens for consistency */}
                <tr className="bg-[#EBDCCB] text-[#272727] font-albert text-[14px] tracking-wide">
                  <th className="px-6 md:px-8 py-[22px] font-normal text-left w-[38%] border-r border-[#D9C9B7]/60">
                    Property
                  </th>
                  <th className="px-6 md:px-8 py-[22px] font-normal text-center w-[31%] border-r border-[#D9C9B7]/60">
                    Half Hard R250
                  </th>
                  <th className="px-6 md:px-8 py-[22px] font-normal text-center w-[31%]">
                    Hard R290
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA] font-albert text-[14px] sm:text-[15px] text-[#272727]">
                {tableRows.map((row, idx) => (
                  <tr key={idx} className="bg-white">
                    {/* Property Identification Label Row */}
                    <td className="py-5 sm:py-6 px-4 sm:px-7 font-light text-[#272727] border-r border-[#EAEAEA] align-middle text-[14px] font-albert">
                      {row.property}
                    </td>
                    
                    <td className="py-5 sm:py-6 px-2 text-center border-r border-[#EAEAEA] align-middle font-medium">
                      {row.halfHard}
                    </td>
                    <td className="py-5 sm:py-6 px-2 text-center align-middle font-light">
                      {row.hard}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>

      </div>
    </section>
  );
}
