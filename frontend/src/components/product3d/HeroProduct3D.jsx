import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Copper3DStage from "./Copper3DStage";

/* Product hero: photo first, then 3D.

   The hero photo is what the page loads and paints first (it is the page's
   largest element, so page speed is unchanged). Then:

   - Desktop (lg and up): once the page has finished loading and the browser
     is idle, the 3D model loads in the background over the right half of the
     hero and fades in while the photo fades out.
   - Phone and tablet: the photo stays. A "View in 3D" button under it opens
     the model full screen, so dragging never fights page scrolling.

   Usage: the photo column is passed as a render function that receives a
   class to apply to it (it fades the photo out once the 3D is ready).

   <HeroProduct3D model="tube" title="Straight Copper Tube">
     {(photoClass) => <div className={`... ${photoClass}`}><img .../></div>}
   </HeroProduct3D> */
const DESKTOP = "(min-width: 1024px)";

const HeroProduct3D = ({ model, title, children }) => {
  const [loadDesktop, setLoadDesktop] = useState(false);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  // Desktop: start loading the 3D after the page load, when the browser is idle.
  useEffect(() => {
    if (!window.matchMedia(DESKTOP).matches) return undefined;
    let idle = 0;
    let timer = 0;
    const start = () => {
      const go = () => setLoadDesktop(true);
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(go, { timeout: 2500 });
      else timer = window.setTimeout(go, 800);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, []);

  // Full-screen viewer: lock page scroll and close on Escape.
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const photoClass = `transition-opacity duration-700 ${ready ? "lg:opacity-0 lg:pointer-events-none" : ""}`;

  return (
    <>
      {children(photoClass)}

      {/* Desktop: the 3D over the right half of the hero. */}
      {loadDesktop && (
        <div
          className={`absolute inset-y-0 right-0 z-[5] hidden w-1/2 transition-opacity duration-700 lg:block ${ready ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <Copper3DStage
            model={model}
            hint={false}
            distanceScale={model === "coil" ? 1.2 : 0.86}
            onReady={() => setReady(true)}
          />
        </div>
      )}

      {/* Phone and tablet: open the 3D full screen. */}
      <div className="flex justify-center lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#14204A]/25 bg-white px-5 py-2.5 font-albert text-[14px] text-[#14204A] transition-colors hover:bg-[#F7F4EF]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Z" strokeLinejoin="round" />
            <path d="M3 7.5 12 12l9-4.5M12 12v9" strokeLinejoin="round" />
          </svg>
          View in 3D
        </button>
      </div>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${title} in 3D`}
            className="fixed inset-0 z-[100] flex flex-col bg-[radial-gradient(circle_at_50%_40%,#FFFFFF_0%,#F3F1EE_75%)]"
          >
            <div className="flex items-center justify-between px-5 py-4">
              <span className="font-albert text-[15px] font-medium text-[#14204A]">{title} in 3D</span>
              <button
                type="button"
                aria-label="Close 3D view"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#14204A]/20 bg-white text-[22px] leading-none text-[#14204A]"
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <Copper3DStage model={model} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default HeroProduct3D;
