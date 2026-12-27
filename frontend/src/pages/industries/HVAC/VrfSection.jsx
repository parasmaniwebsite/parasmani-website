import SwipeTable from "../../../components/SwipeTable";
import parasmaniLogo from "../../../assets/products/sct/availableBrand1.webp";
import ptpLogo from "../../../assets/about/parasmaniabt2.webp";
import parasmaniSheet from "../../../assets/downloads/Spec-Sheets/Parasmani-HVAC-R-Copper-Tubes-TDS.pdf";
import ptpSheet from "../../../assets/downloads/Spec-Sheets/PTP-K-Series-HVAC-R-Copper-Tubes-TDS.pdf";
import { VRF_POINTS, VRF_SIZES } from "./vrfData";

const COLUMNS = ["Size", "OD (mm)", "Wall (mm)", "kg per metre", "Straight, max MPa", "Coil, max MPa"];

const BRANDS = [
  { name: "Parasmani", logo: parasmaniLogo, sheet: parasmaniSheet, file: "Parasmani-HVAC-R-Copper-Tubes-TDS.pdf" },
  { name: "PTP K-Series", logo: ptpLogo, sheet: ptpSheet, file: "PTP-K-Series-HVAC-R-Copper-Tubes-TDS.pdf" },
];

/** VRF and VRV tubes, for both brands. Links can point to /hvac-refrigeration#vrf. */
export default function VrfSection() {
  return (
    <section id="vrf" className="w-full scroll-mt-20 bg-[#F6ECE3]/40 py-15 md:py-24 font-albert">
      <div className="max-w-[1240px] mx-auto px-6 md:px-12 grid gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <span className="eyebrow-2 tracking-[0.3em] uppercase block text-[#C43A26] mb-1">VRF and VRV systems</span>
          <h2 className="h2 tracking-tight leading-[1.15] text-[#272727]">Copper tubes for VRF</h2>
          <p className="p2 mt-4 text-[#4B5563]">
            VRF systems have long pipe runs and many brazed joints. We make straight lengths and coils for them in two
            brands, with the same sizes, tests and documents. Choose the brand approved for your project.
          </p>

          <div className="mt-7 grid grid-cols-2 gap-4">
            {BRANDS.map((brand) => (
              <a
                key={brand.name}
                href={brand.sheet}
                download={brand.file}
                className="flex flex-col items-center gap-3 rounded-xl border border-[#EAE2DA] bg-white px-4 py-4 text-center transition-colors hover:border-[#C68344]"
              >
                <img src={brand.logo} alt={brand.name} loading="lazy" className="h-[56px] w-full object-contain" />
                <span className="text-[13px] text-[#18234D] underline underline-offset-2">Data sheet (PDF)</span>
              </a>
            ))}
          </div>

          <dl className="mt-7 divide-y divide-[#E7DCD1]">
            {VRF_POINTS.map(([label, text]) => (
              <div key={label} className="py-3">
                <dt className="text-[14px] font-medium text-[#272727]">{label}</dt>
                <dd className="text-[14px] text-[#4B5563]">{text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <SwipeTable className="rounded-2xl border border-[#EBEBEB] bg-white">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <caption className="sr-only">VRF copper tube sizes with wall thickness, weight and maximum working pressure</caption>
              <thead>
                <tr className="bg-[#EAECEF] text-[13px] text-[#272727]">
                  {COLUMNS.map((column) => (
                    <th key={column} scope="col" className="px-4 py-3.5 font-normal first:pl-6">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0F0] text-[14px] text-[#4B5563]">
                {VRF_SIZES.map(([size, ...cells]) => (
                  <tr key={`${size}-${cells[1]}`}>
                    <th scope="row" className="whitespace-nowrap py-2.5 pl-6 pr-4 font-medium text-[#272727]">
                      {size}
                    </th>
                    {cells.map((cell, i) => (
                      <td key={COLUMNS[i + 1]} className="px-4 py-2.5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </SwipeTable>
          <p className="mt-4 text-[13px] text-[#646C88]">
            Sizes to JIS H 3300. Calculated pressures, with a safety factor of 2 for hard straight lengths and 3 for soft
            coils. Brazing softens the tube at the joint, so always follow the equipment maker&apos;s pipe table.
          </p>
        </div>
      </div>
    </section>
  );
}
