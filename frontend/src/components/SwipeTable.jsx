import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";

/* Box for a table wider than the screen. On phones the hidden columns gave no
   sign they were there, so while there is more to the right the edge fades out
   and an arrow, which stays on screen along a long table, slides it across. */
const SwipeTable = ({ className = "", children }) => {
  const box = useRef(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const el = box.current;
    const update = () => setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 8);
    const size = new ResizeObserver(update);
    size.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <div className="relative">
      <div ref={box} className={`overflow-x-auto ${className}`}>
        {children}
      </div>
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 w-16 rounded-r-2xl bg-linear-to-l from-white to-transparent py-2 transition-opacity duration-300 ${more ? "" : "opacity-0"}`}
      >
        <button
          type="button"
          aria-label="Show more columns"
          tabIndex={-1}
          onClick={() => box.current.scrollBy({ left: box.current.clientWidth * 0.6, behavior: "smooth" })}
          className={`sticky top-[45vh] ml-auto mr-2 flex h-10 w-10 items-center justify-center rounded-full border border-[#C68345]/60 bg-white text-[#19234D] shadow-md ${more ? "pointer-events-auto" : ""}`}
        >
          <ChevronRight size={20} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
};

export default SwipeTable;
