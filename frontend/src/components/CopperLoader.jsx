import { useEffect, useState } from "react";

/* Loading sign for real waits only: a tube slides in and winds into a coil,
   with the steps of making one written below (processSteps on the Quality page,
   in the same order). Only slow loads show it: for the first WAIT_MS the space stays
   empty, as a sign that comes and goes in a blink can't be read. The next wait carries
   on from the step the last one reached. */
const STEPS = [
  "Casting the copper",
  "Extruding the shell",
  "Drawing the tube",
  "Cutting to length",
  "Winding the coil",
  "Annealing the copper",
  "Inspecting the surface",
  "Eddy current testing",
  "Packing your tubes",
];
const WAIT_MS = 800;
const STEP_MS = 1500;
let reached = 0;

// Straight tube in from the right, then five half turns inward.
const TUBE = "M116 54H60A21 21 0 0 1 60 12A18 18 0 0 1 60 48A15 15 0 0 1 60 18A12 12 0 0 1 60 42A9 9 0 0 1 60 24";

const CopperLoader = ({ className = "", signClassName = "" }) => {
  const [slow, setSlow] = useState(false);
  const [step, setStep] = useState(reached);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!slow) return;
    const timer = setInterval(() => {
      reached = (reached + 1) % STEPS.length;
      setStep(reached);
    }, STEP_MS);
    return () => {
      clearInterval(timer);
      reached = (reached + 1) % STEPS.length;
    };
  }, [slow]);

  return (
    <div role="status" className={`flex items-center justify-center ${className}`}>
      {slow && (
        <div className={`copper-loader flex flex-col items-center justify-center gap-4 ${signClassName}`}>
          <span className="sr-only">Loading</span>
          <svg aria-hidden="true" viewBox="0 0 120 64" className="h-[76px] w-[142px]" fill="none" strokeLinejoin="round">
            <path d={TUBE} pathLength="1" stroke="#8F4E30" strokeWidth="5.4" />
            <path d={TUBE} pathLength="1" stroke="#D98A62" strokeWidth="4.2" />
            <path d={TUBE} pathLength="1" stroke="#FFD2B5" strokeWidth="1.3" />
          </svg>
          <span aria-hidden="true" className="p3 text-center text-[#14204A]">
            {STEPS[step]}…
          </span>
        </div>
      )}
    </div>
  );
};

export default CopperLoader;
