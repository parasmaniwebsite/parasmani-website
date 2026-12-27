import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import SpecPreview3D from '../../../components/product3d/SpecPreview3D';
// Trimmed variants: the originals carry large transparent margins that make
// object-contain letterbox the subject down to a fraction of the frame.
import od from "../../../assets/products/copperFitting/specificationImg1Trim.webp";
import wallthickness from "../../../assets/products/copperFitting/specificationImg2Trim.webp";
import standardlength from "../../../assets/products/copperFitting/specificationImg4Trim.webp";
import temper from "../../../assets/products/copperFitting/specificationImg3Trim.webp";

export default function CFbyTheNumbers() {
  const [activeTab, setActiveTab] = useState('od');

  // Size Range: fixed steps across the 6-130 mm range.
  const SIZE_STEPS = [6.35, 9.52, 12.70, 19.05, 28.58, 54.10, 79.38, 130];
  const [sizeIndex, setSizeIndex] = useState(2);
  const sizeValue = SIZE_STEPS[sizeIndex];
  const sizePct = (sizeIndex / (SIZE_STEPS.length - 1)) * 100;
  const fmtMM = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

  // Wall Thickness: continuous 0.70-3.25 mm, drawn to scale for a 22.23 mm tube (fixed socket I.D.)
  const WALL = { min: 0.70, max: 3.25 };
  const WALL_REF_OD = 22.23;
  const [wallPct, setWallPct] = useState(20);
  const currentWall = WALL.min + (wallPct / 100) * (WALL.max - WALL.min);

  // Types Available: the one turned to the front of the turntable.
  const TYPES = [
    { id: 'elbow90', label: '90° Elbow' },
    { id: 'elbow45', label: '45° Elbow' },
    { id: 'coupling', label: 'Coupling' },
    { id: 'reducer', label: 'Reducer' },
    { id: 'tee', label: 'Equal Tee' },
    { id: 'ubend', label: 'U Bend' },
  ];
  const [fittingType, setFittingType] = useState('elbow90');
  const activeType = TYPES.find((t) => t.id === fittingType);

  // Joining Method: tubes standing off the tee, or inserted and brazed.
  const [inserted, setInserted] = useState(false);

  const pillValue = {
    od: `${fmtMM(sizeValue)} mm`,
    wall: `${currentWall.toFixed(2)} mm`,
    length: activeType.label,
    temper: inserted ? 'Brazed joint' : 'Brazeable',
  }[activeTab];
  const pillUnit = { od: 'Size', wall: 'Wall', length: '', temper: '' }[activeTab];

  const specDetails = {
    od: {
      title: "Size Range",
      label: "ID: 6 mm - 130 mm",
      description: '1/4" to 4" inside diameter — covering all standard HVAC, plumbing, and industrial piping sizes.',
      image: od,
      alt: "Size Range Visual Preview",
      // Inset from the frame edges; the fittings read as a floating product shot.
      imgClass: "p-6 sm:p-12"
    },
    wall: {
      title: "Wall Thickness",
      label: "0.70 mm - 3.25 mm",
      description: "Matched to tube OD — fittings are dimensioned to slip-fit standard copper tube for clean brazed joints.",
      image: wallthickness,
      alt: "Wall Thickness Visual Preview",
      // Portrait shot: no padding so the glove runs the full height of the frame.
      imgClass: "object-top"
    },
    length: {
      title: "Types Available",
      label: "6+ types",
      description: "90° & 45° Elbow, Coupling, Reducer, Equal Tee, U Bend and more — plus custom configurations on request.",
      image: standardlength,
      alt: "Types Available Visual Preview",
      imgClass: "p-6 sm:p-12"
    },
    temper: {
      title: "Joining Method",
      label: "Brazeable",
      description: "Compatible with silver brazing alloy and phosphor-copper brazing rod across HVAC, plumbing, medical, and industrial applications.",
      image: temper,
      alt: "Joining Method Visual Preview",
      // Portrait shot: runs the full height, sitting toward the right of the frame.
      imgClass: "object-right"
    }
  };

  const tabOrder = ['od', 'wall', 'length', 'temper'];

  return (
    <section className="w-full bg-[#F7F7F7] py-10 sm:py-16 md:py-20 lg:py-24 px-4 sm:px-6 md:px-12 lg:px-20 select-none font-sans">
      <div className="max-w-7xl mx-auto bg-white rounded-2xl md:rounded-3xl shadow-[0_10px_50px_rgba(0,0,0,0.02)] p-4 sm:p-10 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-16 items-stretch">

        {/* ================= LEFT PANEL CONTROLS ================= */}
        <div className="lg:col-span-5 flex flex-col justify-center w-full order-1">
          <span className="eyebrow-2 text-[#C43A26] tracking-[0.3em] uppercase block mb-1.5 sm:mb-3 font-albert">
            SPECIFICATIONS
          </span>

          <h2 className="h2 text-[#272727] tracking-tight leading-tight mb-5 sm:mb-10">
            By the Numbers
          </h2>

          <div className="flex flex-col gap-2.5 sm:gap-4 w-full lg:max-w-[340px]">
            {tabOrder.map((key) => (
              <div key={key} className="flex flex-col">
                {activeTab !== key ? (
                  <button
                    onClick={() => setActiveTab(key)}
                    className="flex justify-between items-center w-full py-3 sm:py-4 px-4 sm:px-6 rounded-full border border-gray-200 text-[#272727] text-sm bg-white hover:bg-gray-50 transition-all duration-300 font-albert"
                  >
                    <span className="font-light text-[13.5px] sm:text-[15px]">{specDetails[key].title}</span>
                    <Plus size={15} className="text-gray-400" />
                  </button>
                ) : (
                  <div className="bg-white p-4 sm:p-6 rounded-[20px] border border-[#C68344]/40 w-full transition-all duration-300 shadow-sm">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-md text-[#C68344] font-normal text-[13.5px] sm:text-[15px] font-albert">
                        {specDetails[key].label}
                      </span>
                      <Minus size={14} className="text-gray-400 cursor-pointer" onClick={() => setActiveTab('od')} />
                    </div>
                    <p className="text-[12.5px] sm:text-[14px] text-[#454545] font-normal leading-relaxed">
                      {specDetails[key].description}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ================= RIGHT INTERACTIVE SCALE WORKBENCH ================= */}
        <div className="lg:col-span-7 w-full h-[430px] sm:h-[540px] lg:h-[600px] bg-[#F9F3EC] rounded-2xl border border-[#F2E5D9] overflow-hidden p-4 sm:p-8 relative flex flex-col justify-between order-2">

          {/* Header Metadata Display */}
          <div className="w-full flex justify-between items-center relative z-10">
            <span className="font-albert text-[11px] sm:text-[15px] tracking-wider text-[#373737] uppercase font-light">
              Scale Preview
            </span>
            <div className="px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full border border-[#C68344] text-[12px] sm:text-[16px] font-medium text-[#666666] bg-[#F9F3EC]/80 backdrop-blur-sm">
              <span className="text-[#272727] font-light mr-1">{pillValue}</span>
              {pillUnit && <span className="text-[#666666] font-light mr-1">{pillUnit}</span>}
            </div>
          </div>

          {/* One persistent 3D scene for all four tabs: changing tab glides the
              camera from one display to the next. Until the 3D is up (or
              without WebGL) the tab's photo is the fallback. */}
          <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            <SpecPreview3D
              mode="fittings"
              tab={activeTab}
              values={{ size: sizeValue, wall: currentWall, type: fittingType, inserted }}
              fallback={
                <img
                  src={specDetails[activeTab].image}
                  alt={specDetails[activeTab].alt}
                  className={`absolute inset-0 w-full h-full object-contain select-none pointer-events-none ${specDetails[activeTab].imgClass}`}
                />
              }
            />
          </div>

          {/* SIZE RANGE: fixed steps */}
          {activeTab === 'od' && (
            <div className="w-full max-w-xl mx-auto px-1 pb-1 relative z-10 mt-auto flex flex-col">
              <div className="relative w-full mb-5 px-4 sm:px-6 flex items-center select-none pt-4 h-6">
                <div className="relative w-full h-full flex items-center">
                  <div
                    className="absolute bottom-full mb-7 pointer-events-none z-30 flex flex-col items-center transition-[left] duration-200"
                    style={{ left: `${sizePct}%`, transform: 'translateX(-50%)' }}
                  >
                    <div className="bg-[#BC6C3D] text-white text-[12px] font-medium px-2.5 py-0.5 sm:py-1 rounded-lg shadow-md whitespace-nowrap relative flex items-center justify-center min-w-[50px] text-center h-[24px] sm:h-[28px]">
                      {fmtMM(sizeValue)} mm
                      <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-[#BC6C3D] sm:border-l-[5px] sm:border-r-[5px] sm:border-t-[5px]" />
                    </div>
                  </div>
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-[#E9D6C5] rounded-full">
                    <div className="h-full bg-[#BC6C3D] rounded-full transition-[width] duration-200" style={{ width: `${sizePct}%` }} />
                  </div>
                  <div
                    className="absolute w-4 h-4 rounded-full border-[3px] bg-[#BC6C3D] border-[#FAF3EC] shadow-md transition-[left] duration-100 pointer-events-none z-20 top-1/2"
                    style={{ left: `${sizePct}%`, transform: 'translate(-50%, -50%)' }}
                  />
                  <input
                    type="range"
                    min="0"
                    max={SIZE_STEPS.length - 1}
                    step="1"
                    value={sizeIndex}
                    onChange={(e) => setSizeIndex(parseInt(e.target.value, 10))}
                    aria-label="Fitting size"
                    className="w-full h-full opacity-0 cursor-pointer relative z-30"
                  />
                </div>
              </div>
              <div className="relative w-full h-4 px-4 sm:px-6 text-[10px] sm:text-xs font-light font-albert pb-1">
                {SIZE_STEPS.map((step, idx) => {
                  const pct = (idx / (SIZE_STEPS.length - 1)) * 100;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setSizeIndex(idx)}
                      style={{ left: `${pct}%`, transform: `translateX(-${pct}%)` }}
                      className={`absolute top-0 after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] transition-colors duration-200 hover:text-[#BC6C3D] focus:outline-none whitespace-nowrap ${sizeIndex === idx ? 'text-[#BC6C3D] font-bold' : 'text-[#666666] font-normal'}`}
                    >
                      {fmtMM(step)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* WALL THICKNESS: continuous */}
          {activeTab === 'wall' && (
            <div className="w-full max-w-xl mx-auto px-1 pb-1 relative z-10 mt-auto flex flex-col">
              <div className="relative w-full mb-5 pt-4 px-4 sm:px-6 flex items-center h-6">
                <div className="relative w-full h-full flex items-center">
                  <div
                    className="absolute bottom-full mb-7 pointer-events-none z-30 flex flex-col items-center"
                    style={{ left: `${wallPct}%`, transform: 'translateX(-50%)' }}
                  >
                    <div className="bg-[#BC6C3D] text-white text-[12px] font-medium px-2.5 py-0.5 sm:py-1 rounded-lg shadow-md whitespace-nowrap relative flex items-center justify-center min-w-[50px] text-center h-[24px] sm:h-[28px]">
                      {currentWall.toFixed(2)} mm
                      <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[4px] border-t-[#BC6C3D] sm:border-l-[5px] sm:border-r-[5px] sm:border-t-[5px]" />
                    </div>
                  </div>
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-[#E9D6C5] rounded-full">
                    <div className="h-full bg-[#BC6C3D] rounded-full" style={{ width: `${wallPct}%` }} />
                  </div>
                  <div
                    className="absolute w-4 h-4 rounded-full border-[3px] bg-[#BC6C3D] border-[#FAF3EC] shadow-md pointer-events-none z-20 top-1/2"
                    style={{ left: `${wallPct}%`, transform: 'translate(-50%, -50%)' }}
                  />
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="any"
                    value={wallPct}
                    onChange={(e) => setWallPct(Number(e.target.value))}
                    aria-label="Wall thickness"
                    className="w-full h-full opacity-0 cursor-pointer relative z-30"
                  />
                </div>
              </div>
              <div className="flex justify-between px-4 sm:px-6 text-xs sm:text-sm text-[#231F20]/70 font-light font-albert">
                <span className="cursor-pointer hover:text-[#BC6C3D] transition-colors whitespace-nowrap" onClick={() => setWallPct(0)}>
                  {WALL.min.toFixed(2)} mm
                </span>
                <span className="text-[11px] sm:text-[12px] text-[#666666] text-center">
                  to scale for a {WALL_REF_OD.toFixed(2)} mm tube
                </span>
                <span className="cursor-pointer hover:text-[#BC6C3D] transition-colors whitespace-nowrap" onClick={() => setWallPct(100)}>
                  {WALL.max.toFixed(2)} mm
                </span>
              </div>
            </div>
          )}

          {/* TYPES AVAILABLE: same control as the straight tube's temper toggle */}
          {activeTab === 'length' && (
            <div className="relative z-10 mt-auto w-full max-w-md mx-auto px-1 sm:px-2 pb-1">
              <div className="bg-[#F6ECE3] p-2 sm:p-3 rounded-2xl grid grid-cols-3 gap-1">
                {TYPES.map((t) => {
                  const isActive = fittingType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFittingType(t.id)}
                      aria-pressed={isActive}
                      className={`py-2 px-1 rounded-xl text-[12px] sm:text-[13px] font-medium whitespace-nowrap transition-all duration-200 ${isActive
                        ? "bg-white text-[#231F20] shadow-sm border border-[#C68344]"
                        : "text-[#6E645E] hover:bg-white/40 border border-transparent"
                        }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* JOINING METHOD: put the joint together, or take it apart */}
          {activeTab === 'temper' && (
            <div className="relative z-10 mt-auto mx-auto px-1 pb-1">
              <div className="bg-[#F6ECE3] p-2 sm:p-3 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setInserted((v) => !v)}
                  aria-pressed={inserted}
                  className="min-w-[150px] flex flex-col items-center justify-center py-2 px-4 rounded-xl bg-white text-[#231F20] shadow-sm border border-[#C68344] transition-all duration-200"
                >
                  <span className="text-[14px] sm:text-[16px] font-normal px-3 py-1.5 sm:py-2 rounded-md mb-1 sm:mb-1.5 bg-[#C68344] text-white tracking-wider whitespace-nowrap">
                    {inserted ? 'Take apart' : 'Insert'}
                  </span>
                  <span className="text-[11px] sm:text-[13px] font-medium sm:tracking-wide whitespace-nowrap">
                    {inserted ? 'Brazed joint' : 'Slide in and braze'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
