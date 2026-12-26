import { useEffect, useRef, useState } from "react";

/**
 * Background video that shows its poster first and downloads only when it is
 * about to scroll into view. Phones get the smaller file.
 *
 * The poster is a picture of its own and the video stays clear until it runs.
 * Where a phone holds the video back (iPhones in Low Power Mode) the visitor
 * sees the poster, not the phone's play button; the next touch starts it.
 * className must place both in the same box, e.g. "absolute inset-0".
 */
const DeferredVideo = ({ src, mobileSrc, poster, className }) => {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      const id = setTimeout(() => setNear(true), 0);
      return () => clearTimeout(id);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "400px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || running) return undefined;
    const touched = () => ref.current?.play().catch(() => {});
    document.addEventListener("touchend", touched);
    return () => document.removeEventListener("touchend", touched);
  }, [near, running]);

  return (
    <>
      <img src={poster} alt="" loading="lazy" decoding="async" className={className} />
      <video
        ref={ref}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        onPlaying={() => setRunning(true)}
        className={`${className} ${running ? "" : "opacity-[0.01]"}`}
      >
        {near && <source src={mobileSrc} type="video/mp4" media="(max-width: 767px)" />}
        {near && <source src={src} type="video/mp4" />}
      </video>
    </>
  );
};

export default DeferredVideo;
