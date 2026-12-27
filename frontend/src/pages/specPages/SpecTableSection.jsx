import SwipeTable from "../../components/SwipeTable";

/**
 * A reference table section: eyebrow, h2, intro, plain HTML table, footnote.
 * Plain HTML so Google and AI tools can read every value. Styling follows the
 * weight chart on /weight-calculator (weightCalculator/WeightChartSection.jsx).
 *
 * columns: [{ label, align? }]  rows: arrays of cell text, the first cell is the row header.
 * `children` renders under the table, before the footnote.
 */
export default function SpecTableSection({
  eyebrow,
  title,
  intro,
  caption,
  columns,
  rows,
  footnote,
  minWidth = 720,
  children,
  tint = false,
}) {
  return (
    <section className={`w-full py-15 md:py-24 ${tint ? "bg-[#FBFBFB]" : "bg-white"}`}>
      <div className="max-w-[1140px] mx-auto px-6 md:px-12">
        <div className="text-left mb-10 md:mb-12">
          <span className="eyebrow-2 tracking-[0.3em] uppercase block font-albert text-[#C43A26] mb-1">
            {eyebrow}
          </span>
          <h2 className="h2 tracking-tight text-[#272727]">{title}</h2>
          {intro && <p className="p2 font-albert text-[#4B5563] mt-4 max-w-[760px]">{intro}</p>}
        </div>

        <SwipeTable className="rounded-2xl border border-gray-100 bg-white">
          <table className="w-full border-collapse text-left table-auto" style={{ minWidth }}>
            <caption className="sr-only">{caption || title}</caption>
            <thead>
              <tr className="bg-[#EFE5DA] text-[#272727] font-albert text-[12px] uppercase tracking-[0.12em]">
                {columns.map((col, i) => (
                  <th key={col} scope="col" className={`py-[18px] px-4 font-normal ${i === 0 ? "pl-6" : ""}`}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-albert text-[13px] text-[#4B5563]">
              {rows.map((row, r) => (
                <tr key={r} className="hover:bg-gray-50/60 transition-colors duration-150">
                  {row.map((cell, c) =>
                    c === 0 ? (
                      <th key={c} scope="row" className="py-3 px-4 pl-6 text-left align-baseline text-[15px] font-medium text-[#272727] whitespace-nowrap">
                        {cell}
                      </th>
                    ) : (
                      <td key={c} className="py-3 px-4 align-baseline">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </SwipeTable>

        {children}

        {footnote && <p className="text-xs sm:text-[13px] text-[#646C88] mt-4 font-albert">{footnote}</p>}
      </div>
    </section>
  );
}
