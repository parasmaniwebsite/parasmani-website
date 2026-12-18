import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Copper3DStage from "./Copper3DStage";

/* "View in 3D" button for a product hero. The hero keeps its real product
   photo; this button opens the 3D model full screen, on every screen size.

   Nothing 3D is downloaded until the button is pressed: three.js and the
   model load only then, so the page costs visitors who never open it
   nothing. Full screen also means dragging the model never fights page
   scrolling on phones. */
const View3DButton = ({ model, title, className = "" }) => {
  const [open, setOpen] = useState(false);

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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 rounded-full border border-[#14204A]/25 bg-white px-5 py-2.5 font-albert text-[14px] text-[#14204A] transition-colors hover:bg-[#F7F4EF] ${className}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Z" strokeLinejoin="round" />
          <path d="M3 7.5 12 12l9-4.5M12 12v9" strokeLinejoin="round" />
        </svg>
        View in 3D
      </button>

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
              <Copper3DStage model={model} distanceScale={model === "tube" ? 1.15 : 1} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default View3DButton;
