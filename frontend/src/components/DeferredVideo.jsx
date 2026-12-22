import { useEffect, useRef, useState } from "react";

/**
 * Background video that shows its poster first and downloads only when it is
 * about to scroll into view. Phones get the smaller file.
 */
const DeferredVideo = ({ src, mobileSrc, poster, className }) => {
  const ref = useRef(null);
  const [near, setNear] = useState(false);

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

  return (
    <video ref={ref} poster={poster} autoPlay muted loop playsInline className={className}>
      {near && <source src={mobileSrc} type="video/mp4" media="(max-width: 767px)" />}
      {near && <source src={src} type="video/mp4" />}
    </video>
  );
};

export default DeferredVideo;
