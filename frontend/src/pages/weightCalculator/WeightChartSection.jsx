import SwipeTable from "../../components/SwipeTable";
import { Link } from "react-router-dom";
import { CHART_SIZES, CHART_WALLS, chartWeight } from "./weightChartData";

/**
 * Copper tube weight chart (kg per metre) below the calculator. Plain HTML
 * table so Google and AI tools can read every value; styling follows the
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
            Theoretical weight of seamless copper tube for common sizes, worked out with the same
            formula as the calculator above. Multiply by 3 for a standard 3 m length. For any other
            size, enter it in the calculator.
          </p>
        </div>

        <SwipeTable className="rounded-2xl border border-gray-100">
          <table className="w-full min-w-[720px] border-collapse text-center table-auto">
            <caption className="sr-only">Copper pipe weight in kg per metre by outside diameter and wall thickness</caption>
            <thead>
              <tr className="bg-[#EFE5DA] text-[#272727] font-albert text-[12px] uppercase tracking-[0.12em]">
                <th scope="col" className="py-[18px] px-6 text-left font-normal">Outside diameter</th>
                {CHART_WALLS.map((w) => (
                  <th key={w.mm} scope="col" className="py-[18px] px-3 font-normal">
                    {w.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-albert text-[13px] text-[#4B5563]">
              {CHART_SIZES.map((size) => (
                <tr key={size.label} className="hover:bg-gray-50/60 transition-colors duration-150">
                  <th scope="row" className="py-3 px-6 text-left text-[15px] font-medium text-[#272727] whitespace-nowrap">
                    {size.label}
                  </th>
                  {CHART_WALLS.map((w) => {
                    const kg = chartWeight(size, w.mm);
                    return (
                      <td
                        key={w.mm}
                        className={`py-3 px-3 ${kg ? "text-[#C48A54] text-[16px] font-bold" : "text-gray-300"}`}
                      >
                        {kg ? kg.toFixed(3) : "–"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </SwipeTable>

        <p className="text-xs sm:text-[13px] text-[#646C88] mt-4 font-albert">
          Weights in kg per metre, based on copper density 8.94 g/cm³. Actual weight varies within
          the tolerance of the standard the tube is made to. For inside diameter and working
          pressure by size, see the{" "}
          <Link to="/copper-tube-size-chart" className="text-[#C68345] underline underline-offset-2 hover:text-[#19234D]">
            copper tube size chart
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
