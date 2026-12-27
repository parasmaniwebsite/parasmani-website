import FlipCard from "../../../components/FlipCard";

export default function ComplianceSection({ complianceData = [] }) {
    return (
        <section className="w-full bg-[#FFFFFF] pt-10 pb-14 px-6 md:px-12 lg:px-16 select-none font-albert">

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
            <div className="max-w-[1320px] mx-auto flex flex-wrap justify-center gap-x-5 gap-y-6">
                {/* Widths mirror the old 1/2/4-column grid; flex-wrap centres whatever is left on the last row */}
                {complianceData.map((item) => (
                    <FlipCard key={item.title} {...item} className="w-full sm:w-[calc(50%-10px)] lg:w-[calc(25%-15px)]" />
                ))}
            </div>
        </section>
    );
}
