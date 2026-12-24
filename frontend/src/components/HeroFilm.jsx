import { useEffect, useRef, useState } from "react";
import Hero from "./Hero";

/* First screen: the heading and buttons, there from the first paint, with a
   short film playing above them that stops on the logo.

   The film is decoration and never holds the page up. It is fetched only once
   everything else has loaded; on slow or data-saving connections, or if it
   does not arrive in time, the finished logo is shown instead. It plays when
   the site is opened or refreshed, not when a visitor comes back to Home from
   another page.

   Files are served from public/ at fixed paths rather than imported: an
   indexable video needs a stable URL that the sitemap can name. They are
   rendered by scripts/home-video on pure white, with nothing touching the
   edge of the frame, so the frame is invisible and can be scaled to any
   space. Upright screens get their own, squarer cut. */
const FILM = "/videos/copper-product-range";
const UPRIGHT = "(max-aspect-ratio: 4/5)";
const PAGE_BY = 6000; // ms: a page slower than this gets the logo, not the film
const FILM_BY = 6000; // ms for the film to arrive once asked for

/* Picture and film share one box. The film is a pixel smaller, because search
   engines time the page by its largest item: that must be the picture, there
   from the start, and not the film. */
const FIT = "absolute inset-0 m-auto h-auto w-auto";

let played = false; // since this page load

const slowConnection = () => {
  const c = navigator.connection;
  return Boolean(c && (c.saveData || /2g|3g/.test(c.effectiveType || "")));
};

const slowPage = () => performance.getEntriesByType("navigation")[0]?.loadEventEnd > PAGE_BY;

const Still = ({ film, frame }) => (
  <picture>
    <source srcSet={`${film}-mobile-${frame}.webp`} media={UPRIGHT} />
    <img
      src={`${film}-${frame}.webp`}
      alt={frame === "end" ? "Parasmani logo" : "Parasmani straight copper tube with yellow end caps"}
      fetchPriority="high"
      className={`${FIT} max-h-full max-w-full`}
    />
  </picture>
);

/* film: where the film's files are. always: play even if one has played since
   the page loaded, or the connection is slow. Both are for
   scripts/home-video/review, where the films to choose from are shown in this
   same layout. */
const HeroFilm = ({ film = FILM, always = false }) => {
  const video = useRef(null);
  // wait: first frame shown as a picture. film: film on top of it.
  // end: the logo as a picture.
  const [phase, setPhase] = useState(played && !always ? "end" : "wait");
  const [cut, setCut] = useState("");
  // Hidden until it runs; the picture under it is the same first frame.
  const [running, setRunning] = useState(false);

  // Fetch the film after the page itself has finished loading.
  useEffect(() => {
    if (phase !== "wait") return undefined;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const begin = () => {
      played = true;
      if (calm || (!always && (slowConnection() || slowPage()))) {
        setPhase("end");
        return;
      }
      setCut(window.matchMedia(UPRIGHT).matches ? "-mobile" : "");
      setPhase("film");
    };
    let timer;
    const soon = () => {
      timer = setTimeout(begin, 200);
    };
    const late = setTimeout(
      () => {
        if (always || document.readyState === "complete") return;
        played = true;
        setPhase("end");
      },
      Math.max(0, PAGE_BY - performance.now()),
    );
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
    return () => {
      clearTimeout(timer);
      clearTimeout(late);
      window.removeEventListener("load", soon);
    };
  }, [phase, always]);

  // Play it once enough has arrived to run without stopping.
  useEffect(() => {
    if (phase !== "film") return undefined;
    const v = video.current;
    let live = true;
    let timer;
    const end = () => live && setPhase("end");
    const start = () => {
      clearTimeout(timer);
      // In a background tab the browser holds the film back; it starts when
      // the tab is opened.
      if (document.hidden) return;
      if (v.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
        // Refused outright in iPhone Low Power Mode, for one.
        if (!v.ended) v.play().catch((e) => e.name === "NotAllowedError" && end());
      } else timer = setTimeout(end, always ? 60000 : FILM_BY);
    };
    v.addEventListener("canplaythrough", start);
    document.addEventListener("visibilitychange", start);
    start();
    return () => {
      live = false;
      clearTimeout(timer);
      v.removeEventListener("canplaythrough", start);
      document.removeEventListener("visibilitychange", start);
      v.pause();
      v.removeAttribute("src"); // stops the download
      v.load();
    };
  }, [phase, always]);

  return (
    <div className="relative flex h-[calc(100svh-65px)] min-h-[420px] w-full flex-col overflow-clip bg-white max-sm:pb-[56px]">
      <div className="relative min-h-[90px] flex-1">
        <Still film={film} frame={phase === "end" ? "end" : "start"} />
        {phase === "film" && (
          <video
            ref={video}
            src={`${film}${cut}.mp4`}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onPlaying={() => setRunning(true)}
            onError={() => setPhase("end")}
            className={`${FIT} max-h-[calc(100%-1px)] max-w-[calc(100%-1px)] ${running ? "" : "opacity-0"}`}
          />
        )}
      </div>
      <div className="relative z-10 w-full shrink-0 overflow-x-hidden">
        <Hero />
      </div>
    </div>
  );
};

export default HeroFilm;
