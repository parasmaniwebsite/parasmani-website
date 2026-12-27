import { useEffect, useRef, useState } from "react";
import Hero from "./Hero";
import { afterPageLoad, keepItLight } from "../utils/lightLoading";

/* First screen: the heading and buttons, there from the first paint, with a
   short film playing above them that starts from the logo and stops on it.

   The logo is a picture that is always there. The film is laid over it, and
   only once every byte of it has arrived, so a weak connection can never leave
   it stuck half way: until then, or if it is late, blocked or stalls, the
   visitor simply sees the logo. The page never waits for it. It is left out
   with data saving or reduced motion on, and plays when the site is opened or
   refreshed, not when a visitor comes back to Home from another page. It
   never loops: it plays again only when the visitor has scrolled it out of
   sight and comes back up to it.

   Files are served from public/ at fixed paths rather than imported: an
   indexable video needs a stable URL that the sitemap can name. They are
   rendered on pure white by scripts/home-video/films/glide.js, which is on the
   film-update branch only. Upright
   screens get their own, squarer cut. */
const FILM = "/videos/copper-product-range";
const UPRIGHT = "(max-aspect-ratio: 4/5)";
const PAGE_BY = 3000; // ms to wait for the page to load before asking for the film
const FILM_BY = 30000; // ms for the whole film to arrive; after that, stay on the logo
const STALL = 2500; // ms without a new frame before going back to the logo

/* Picture and film share one box. Everything happens in the upper 69% of the
   frame (65% in the upright cut), which fills the space above the copy; the
   rest runs on under the copy, so nothing is cut off along a line there.
   Wide screens show the middle of a very wide frame. Upright ones show the full
   width, its busy part centred between the menu bar and the heading. */
const FIT =
  "absolute left-0 top-0 h-[calc(100%/0.69)] max-w-none object-cover object-top " +
  "[@media(max-aspect-ratio:4/5)]:top-1/2 [@media(max-aspect-ratio:4/5)]:h-auto [@media(max-aspect-ratio:4/5)]:-translate-y-[30.2%]";
/* The film is a pixel narrower, because search engines time the page by its
   largest item: that must be the picture, there from the start, not the film.
   While the film runs, the picture's edge is clipped so it can't show there. */
const PICTURE = `${FIT} w-full`;
const MOVING = `${FIT} w-[calc(100%-1px)]`;

let played = false; // since this page load

const Logo = ({ covered }) => (
  <picture>
    <source srcSet={`${FILM}-mobile-end.webp`} media={UPRIGHT} />
    <img
      src={`${FILM}-end.webp`}
      alt="Parasmani logo"
      fetchPriority="high"
      className={`${PICTURE} ${covered ? "[clip-path:inset(0_2px_0_0)]" : ""}`}
    />
  </picture>
);

const HeroFilm = () => {
  const video = useRef(null);
  const [film, setFilm] = useState(""); // address of the downloaded film
  const [running, setRunning] = useState(false);

  // After the page itself has loaded, download the whole film.
  useEffect(() => {
    if (played) return undefined;
    const download = new AbortController();
    let late;
    let url;
    const cancel = afterPageLoad(async () => {
      if (keepItLight()) return;
      late = setTimeout(() => download.abort(), FILM_BY);
      const cut = window.matchMedia(UPRIGHT).matches ? "-mobile" : "";
      try {
        const res = await fetch(`${FILM}${cut}.mp4`, { signal: download.signal });
        if (!res.ok) return;
        const file = await res.blob();
        if (download.signal.aborted) return;
        url = URL.createObjectURL(file);
        setFilm(url);
      } catch {
        // Late or offline: the logo stays.
      } finally {
        clearTimeout(late);
      }
    }, PAGE_BY);
    return () => {
      cancel();
      clearTimeout(late);
      download.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  // Play it once, and once more each time it is scrolled back to. iPhones in Low Power Mode refuse until the visitor touches
  // the page, so try again then, if the film is still on screen.
  useEffect(() => {
    if (!film) return undefined;
    const v = video.current;
    let at = 0;
    let since = performance.now();
    const play = () => {
      if (document.hidden || v.ended) return;
      since = performance.now();
      v.play().catch(() => {});
    };
    const touched = () => {
      if (v.paused && v.getBoundingClientRect().bottom > 200) play();
    };
    const guard = setInterval(() => {
      if (v.ended || document.hidden || v.currentTime !== at) {
        at = v.currentTime;
        since = performance.now();
      } else if (at > 0 && performance.now() - since > STALL) {
        setFilm("");
        setRunning(false);
      }
    }, 500);
    let away = false; // scrolled right out of sight
    const sight = new IntersectionObserver(
      ([{ isIntersecting, intersectionRatio }]) => {
        if (!isIntersecting) away = true;
        else if (away && intersectionRatio >= 0.6) {
          away = false;
          if (!v.ended) return;
          v.currentTime = 0; // the first frame is the logo too, so nothing jumps
          play();
        }
      },
      { threshold: [0, 0.6] },
    );
    sight.observe(v.parentElement);
    document.addEventListener("visibilitychange", play);
    document.addEventListener("touchend", touched);
    document.addEventListener("click", touched);
    play();
    return () => {
      clearInterval(guard);
      sight.disconnect();
      document.removeEventListener("visibilitychange", play);
      document.removeEventListener("touchend", touched);
      document.removeEventListener("click", touched);
      v.pause();
    };
  }, [film]);

  return (
    // Phones: the film takes what the heading and buttons leave of the first
    // screen (they and the WhatsApp button need 263px, the menu bar 65px); the
    // paragraph comes after it.
    <div className="relative flex w-full flex-col overflow-clip bg-white sm:h-[calc(100svh-65px)] sm:min-h-[420px]">
      <div className="relative min-h-[90px] max-sm:h-[calc(100svh-328px)] max-sm:min-h-[200px] max-sm:shrink-0 sm:flex-1">
        <Logo covered={running} />
        {film && (
          <video
            ref={video}
            src={film}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            // Shown once frames are really moving, and cleared at the end to
            // uncover the logo, which its last frame matches.
            onTimeUpdate={(e) => {
              if (running || e.target.ended || !e.target.currentTime) return;
              played = true;
              setRunning(true);
            }}
            onEnded={() => setRunning(false)}
            onError={() => {
              setFilm("");
              setRunning(false);
            }}
            // All but clear until it runs, then faded in over the logo. Not
            // fully clear, in case a phone will not start a film it takes for
            // hidden.
            className={`${MOVING} transition-opacity duration-500 ${running ? "" : "opacity-[0.01]"}`}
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
