/* The first screen with a dark picture or film running to every edge, and the
   home page's heading and buttons in light colours on top. Review only: the
   words are the ones in src/components/Hero.jsx. */
import { useEffect, useRef, useState } from "react";

const UPRIGHT = "(max-aspect-ratio: 4/5)";

/* The film keeps its own shape and is hung from the top, so nothing in it is
   cut off on a longer or wider screen; its edges melt into the same dark. */
const Film = ({ film }) => {
  const video = useRef(null);
  const [ended, setEnded] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [running, setRunning] = useState(false);
  const [cut] = useState(() => (window.matchMedia(UPRIGHT).matches ? "-mobile" : ""));
  useEffect(() => {
    // Refused outright in iPhone Low Power Mode, for one: then the logo.
    video.current?.play().catch((e) => e.name === "NotAllowedError" && setEnded(true));
  }, []);
  return (
    <div className="film-box">
      <picture>
        <source srcSet={`${film}-mobile-${ended ? "end" : "start"}.webp`} media={UPRIGHT} />
        <img src={`${film}-${ended ? "end" : "start"}.webp`} alt={ended ? "Parasmani logo" : "Coil of soft copper tube"} fetchPriority="high" />
      </picture>
      {!ended && (
        <video
          ref={video}
          src={`${film}${cut}.mp4`}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          onPlaying={() => setRunning(true)}
          onEnded={() => setEnded(true)}
          onError={() => setEnded(true)}
          className={running ? "" : "opacity-0"}
        />
      )}
    </div>
  );
};

const Picture = ({ look }) => (
  <picture>
    <source srcSet={`${look}-mobile.webp`} media={UPRIGHT} />
    <img src={`${look}.webp`} alt="Parasmani copper tubes" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
  </picture>
);

const DarkHero = ({ film, look }) => (
  <section className="relative flex h-[calc(100svh-65px)] min-h-[480px] w-full flex-col justify-end overflow-clip bg-[#05070d] text-center font-sans">
    {film ? <Film film={film} /> : <Picture look={look} />}
    <div className="shade pointer-events-none absolute inset-x-0 bottom-0 h-[46%]" />
    <div className="relative mx-auto flex w-full max-w-[864px] flex-col items-center px-4 pb-[90px] sm:pb-[30px]">
      <h1 className="eyebrow-1 mb-2 font-albert uppercase tracking-[0.15em] text-[#F2A071]">
        Copper Tube Manufacturer in India · Expertise since 1989
      </h1>
      <p className="h1 leading-[1.1] tracking-normal text-white">Tubes You Can Rely On</p>
      <p className="p1 mt-4 max-w-[720px] font-albert leading-[1.5] text-[#DDE1EA] max-sm:hidden [@media(max-height:720px)]:mt-3 [@media(max-height:720px)]:text-[15px] [@media(max-height:720px)]:leading-[1.4]">
        Parasmani manufactures seamless copper tubes, pancake coils and copper fittings at its plant in Umbergaon, Gujarat, under BIS licence (IS 10773) and ISO 9001, 14001 and 45001.
      </p>
      <div className="mt-[22px] flex flex-wrap items-center justify-center gap-4 [@media(max-height:720px)]:mt-4">
        <button
          type="button"
          onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}
          className="b2 h-[38px] min-w-[148px] rounded-full border border-white/80 px-7 font-medium text-white transition-colors hover:bg-white/10"
        >
          View Products
        </button>
        <button type="button" className="b2 h-[38px] min-w-[148px] rounded-full bg-white px-7 font-medium text-[#14204A] transition-colors hover:bg-[#F7F4EF]">
          Enquire Now
        </button>
      </div>
    </div>
  </section>
);

export default DarkHero;
