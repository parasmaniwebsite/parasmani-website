/* The two films still in the running, over the real home page copy, which shows
   from the start in both.
   First: the whole products, small, over and over.
   Zoom: close up, once, stopping on the mark. */
import { useEffect, useRef, useState } from "react";
import Hero from "../../../src/components/Hero.jsx";

const UPRIGHT = "(max-aspect-ratio: 4/5)";
const SCREEN = "relative h-[calc(100svh-65px)] min-h-[420px] w-full overflow-clip bg-white";
const Film = ({ name, fit, loop = false }) => {
  const video = useRef(null);
  const [cut] = useState(() => (window.matchMedia(UPRIGHT).matches ? "-mobile" : ""));
  const [still, setStill] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    // Refused outright in iPhone Low Power Mode, for one: then the last picture.
    const stop = (e) => e.name === "NotAllowedError" && setStill(true);
    video.current?.play().catch(stop);
  }, []);
  const place = `absolute ${fit}`;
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
      <Film name="first" fit="inset-0 h-full w-full object-contain" loop />
    </div>
    <div className="relative z-10 shrink-0">
      <Hero />
    </div>
  </div>
);

/* The film's own bottom part (31% on desktop, 35% on phones) is empty and runs on
   under the copy, so nothing is cut off along a line above the heading.
   Phones: full width, its busy part centred between the menu bar and the heading. */
const ABOVE_COPY =
  "left-0 top-0 h-[calc(100%/0.69)] w-full max-w-none object-cover object-top " +
  "[@media(max-aspect-ratio:4/5)]:top-1/2 [@media(max-aspect-ratio:4/5)]:h-auto [@media(max-aspect-ratio:4/5)]:-translate-y-[30.2%]";

export const ZoomFilm = () => (
  <div className={`${SCREEN} flex flex-col max-sm:pb-[56px]`}>
    <div className="relative min-h-[90px] flex-1">
      <Film name="zoom" fit={ABOVE_COPY} />
    </div>
    {/* No white behind the copy: the coil fades out softly under it. */}
    <div className="relative z-10 shrink-0 max-sm:[&_.p1]:hidden [&_.bg-white]:bg-transparent">
      <Hero />
    </div>
  </div>
);
