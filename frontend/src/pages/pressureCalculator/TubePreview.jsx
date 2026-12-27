import TubeCrossSection from '../utils/TubeCrossSection';

const TubePreview = ({ od, wall, id }) => {
  const odNum = parseFloat(od) || 0;
  const wallNum = parseFloat(wall) || 0;
  const idNum = parseFloat(id) || 0;

  return (
    <div className="flex flex-col items-center mb-6 sm:mb-10 w-full">
      <p className="text-[12px] sm:text-[14px] font-light tracking-wide text-[#646C88] mb-4 text-center font-albert max-w-xs sm:max-w-none uppercase">
        Cross-Section Showing OD &amp; Wall Thickness (Illustrative)
      </p>
      
      <TubeCrossSection od={odNum} wall={wallNum} />

      {/* Dynamic responsive badge array tags mapping layout logic */}
      <div className="flex flex-wrap items-center justify-center gap-2 font-albert mt-4 w-full">
        <span className="text-[11px] sm:text-[12px] px-2.5 py-1 bg-white border font-medium rounded-full border-[#CFCFCF] text-[#676767] shadow-sm">
          OD: {odNum ? odNum.toFixed(2) : '00.00'} mm
        </span>
        <span className="text-[11px] sm:text-[12px] px-2.5 py-1 bg-white border font-medium rounded-full border-[#CFCFCF] text-[#676767] shadow-sm">
          Wall: {wallNum ? wallNum.toFixed(2) : '00.00'} mm
        </span>
        <span className="text-[11px] sm:text-[12px] px-2.5 py-1 bg-white border font-medium rounded-full border-[#CFCFCF] text-[#676767] shadow-sm">
          ID: {idNum ? idNum.toFixed(2) : '00.00'} mm
        </span>
      </div>
    </div>
  );
};

export default TubePreview;