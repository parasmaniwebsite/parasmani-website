/* Switcher between the film options over the real home page hero. Review only. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../../../src/components/Navbar.jsx";
import ProductsSection from "../../../src/components/ProductsSection.jsx";
import WhatsAppFloat from "../../../src/components/WhatsAppFloat.jsx";
import DarkHero from "./DarkHero.jsx";
import "./review.css";

const OPTIONS = [
  { key: "f", film: "/films/unroll", name: "Film: coil to logo" },
  { key: "1", look: "/looks/wall-ends", name: "Tube pile" },
  { key: "2", look: "/looks/made", name: "Being made" },
  { key: "3", look: "/looks/installed", name: "Installed" },
  { key: "4", look: "/looks/wall-along", name: "Copper wall" },
];

// eslint-disable-next-line react-refresh/only-export-components -- a page, not a module
const Review = () => {
  const asked = new URLSearchParams(window.location.search).get("option");
  const [chosen, setChosen] = useState(() => OPTIONS.find((o) => o.key === asked) || OPTIONS[0]);
  const [run, setRun] = useState(0);
  const show = (option) => {
    setChosen(option);
    setRun((n) => n + 1);
    window.history.replaceState(null, "", `?option=${option.key}`);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <Navbar />
      <div className="relative min-h-screen w-full overflow-x-clip">
        <DarkHero key={run} film={chosen.film} look={chosen.look} />
        <ProductsSection />
      </div>
      <WhatsAppFloat />
      <div className="fixed bottom-[10px] left-[10px] z-[60] flex items-center gap-1 rounded-full bg-[#14204A] p-1 font-albert text-[14px] text-white shadow-lg">
        {OPTIONS.map((o) => (
          <button
            key={o.key}
            type="button"
            aria-pressed={o === chosen}
            onClick={() => show(o)}
            className={`h-[36px] min-w-[36px] rounded-full px-3 font-medium ${o === chosen ? "bg-white text-[#14204A]" : ""}`}
          >
            {o.key.toUpperCase()}
            {o === chosen && <span className="max-lg:hidden"> · {o.name}</span>}
          </button>
        ))}
        {chosen.film && (
          <button type="button" onClick={() => show(chosen)} className="h-[36px] rounded-full px-3 font-medium">
            Replay
          </button>
        )}
      </div>
    </>
  );
};

createRoot(document.getElementById("root")).render(
  <MemoryRouter>
    <Review />
  </MemoryRouter>,
);
