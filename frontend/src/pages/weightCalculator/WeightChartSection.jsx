import SwipeTable from "../../components/SwipeTable";
import { Link } from "react-router-dom";
import { GENERAL_SIZES, GENERAL_WALLS, METRIC } from "../data/tubeSizes";
import { calcWeightPerMeter } from "../utils/copperWeight";

const LINK = "text-[#C68345] underline underline-offset-2 hover:text-[#19234D]";
const ROW_HEAD = "py-3 px-6 text-left text-[15px] font-medium text-[#272727] whitespace-nowrap";
const WEIGHT = "py-3 px-3 text-[#C48A54] text-[16px] font-bold";

/**
 * Copper tube weight charts (kg per metre) below the calculator: the inch sizes
 * of our General Weight Chart and the metric sizes of our data sheet. Plain
 * HTML tables so Google and AI tools can read every value; styling follows the
 * Medical Gas dimensions table.
 */
export default function WeightChartSection() {
  return (
    <section className="w-full py-15 md:py-24 bg-white">
      <div className="max-w-[1140px] mx-auto px-6 md:px-12">
        <div className="text-left mb-10 md:mb-12">
          <span className="eyebrow-2 tracking-[0.3em] uppercase block font-albert text-[#C43A26] mb-1">
            Weight Chart
          </span>
          <h2 className="h2 tracking-tight text-[#272727]">
            Copper Pipe Weight per Metre (kg/m)
          </h2>
          <p className="p2 font-albert text-[#4B5563] mt-4 max-w-[760px]">
            The same sizes and weights as the General Weight Chart in our{" "}
            <Link to="/downloads" className={LINK}>downloads</Link>. Multiply by 3 for a standard 3 m
            length. For any other size, enter it in the calculator.
          </p>
        </div>

        <SwipeTable className="rounded-2xl border border-gray-100">
          <table className="w-full min-w-[720px] border-collapse text-center table-auto">
            <caption className="sr-only">Copper pipe weight in kg per metre by outside diameter and wall thickness</caption>
            <thead>
              <tr className="bg-[#EFE5DA] text-[#272727] font-albert text-[12px] uppercase tracking-[0.12em]">
                <th scope="col" className="py-[18px] px-6 text-left font-normal">Outside diameter</th>
                {GENERAL_WALLS.map((w) => (
                  <th key={w.mm} scope="col" className="py-[18px] px-3 font-normal">
                    {w.mm.toFixed(2)} mm (≈ {w.swg} SWG)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-albert text-[13px] text-[#4B5563]">
              {GENERAL_SIZES.map((size) => (
                <tr key={size.label} className="hover:bg-gray-50/60 transition-colors duration-150">
                  <th scope="row" className={ROW_HEAD}>{size.label}</th>
                  {GENERAL_WALLS.map((w) => (
                    <td key={w.mm} className={WEIGHT}>{calcWeightPerMeter(size.od, w.mm).toFixed(3)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </SwipeTable>

        <h3 className="font-albert text-[20px] font-medium text-[#272727] mt-14 mb-5">Metric sizes</h3>
        <SwipeTable className="rounded-2xl border border-gray-100">
          <table className="w-full min-w-[480px] border-collapse text-center table-auto">
            <caption className="sr-only">Metric copper pipe weight in kg per metre and per 3 m length</caption>
            <thead>
              <tr className="bg-[#EFE5DA] text-[#272727] font-albert text-[12px] uppercase tracking-[0.12em]">
                <th scope="col" className="py-[18px] px-6 text-left font-normal">Outside diameter</th>
                <th scope="col" className="py-[18px] px-3 font-normal">Wall</th>
                <th scope="col" className="py-[18px] px-3 font-normal">Per metre</th>
                <th scope="col" className="py-[18px] px-3 font-normal">Per 3 m length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-albert text-[13px] text-[#4B5563]">
              {METRIC.map((r) => (
                <tr key={`${r.od}-${r.wall}`} className="hover:bg-gray-50/60 transition-colors duration-150">
                  <th scope="row" className={ROW_HEAD}>{r.size}</th>
                  <td className="py-3 px-3 text-[15px]">{r.wall.toFixed(2)} mm</td>
                  <td className={WEIGHT}>{r.kgPerM.toFixed(3)}</td>
                  <td className="py-3 px-3 text-[15px]">{(r.kgPerM * 3).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SwipeTable>

        <p className="text-xs sm:text-[13px] text-[#646C88] mt-4 font-albert">
          Weights in kg per metre, based on copper density 8.94 g/cm³. Actual weight varies within
          the tolerance of the standard the tube is made to. For inside diameter and working
          pressure by size, see the{" "}
          <Link to="/copper-tube-size-chart" className={LINK}>
            copper tube size chart
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
