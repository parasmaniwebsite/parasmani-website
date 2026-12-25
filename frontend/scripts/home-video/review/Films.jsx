/* The two films still in the running, each in the layout it was made for.
   First: small on white above the heading, over and over.
   Zoom: fills the first screen; the heading comes in as it reaches the mark. */
import { useEffect, useRef, useState } from "react";
import Hero from "../../../src/components/Hero.jsx";

const UPRIGHT = "(max-aspect-ratio: 4/5)";
const SCREEN = "relative h-[calc(100svh-65px)] min-h-[420px] w-full overflow-clip bg-white";
const TEXT_AT = 6.5; // s, when the zoomed film leaves room for the heading

const Film = ({ name, fit, loop = false, onTime, onEnd }) => {
  const video = useRef(null);
  const [cut] = useState(() => (window.matchMedia(UPRIGHT).matches ? "-mobile" : ""));
  const [still, setStill] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    // Refused outright in iPhone Low Power Mode, for one: then the last picture.
    const stop = (e) => e.name === "NotAllowedError" && setStill(true);
    video.current?.play().catch(stop);
  }, []);
  useEffect(() => {
    if (still) onEnd?.();
  }, [still, onEnd]);
  const place = `absolute inset-0 h-full w-full ${fit}`;
  return (
    <>
      <img src={`/films/${name}${cut}-${still ? "end" : "start"}.webp`} alt="Parasmani copper tubes, coils and fittings" fetchPriority="high" className={place} />
      {!still && (
        <video
          ref={video}
          src={`/films/${name}${cut}.mp4`}
          muted
          playsInline
          loop={loop}
          preload="auto"
          aria-hidden="true"
          onPlaying={() => setRunning(true)}
          onTimeUpdate={(e) => onTime?.(e.currentTarget.currentTime)}
          onEnded={onEnd}
          onError={() => setStill(true)}
          className={`${place} ${running ? "" : "opacity-0"}`}
        />
      )}
    </>
  );
};

export const FirstFilm = () => (
  <div className={`${SCREEN} flex flex-col max-sm:pb-[56px]`}>
    <div className="relative min-h-[90px] flex-1">
      <Film name="first" fit="object-contain" loop />
    </div>
    <div className="relative z-10 shrink-0">
      <Hero />
    </div>
  </div>
);

export const ZoomFilm = () => {
  const [text, setText] = useState(false);
  const [end] = useState(() => () => setText(true));
  return (
    <div className={SCREEN}>
      <Film name="zoom" fit="object-cover object-[50%_30%]" onTime={(t) => t >= TEXT_AT && setText(true)} onEnd={end} />
      <div className={`absolute inset-x-0 bottom-0 transition-opacity duration-700 max-sm:bg-white max-sm:pb-[56px] max-sm:[&_.p1]:hidden ${text ? "" : "pointer-events-none opacity-0"}`}>
        <Hero />
      </div>
    </div>
  );
};
