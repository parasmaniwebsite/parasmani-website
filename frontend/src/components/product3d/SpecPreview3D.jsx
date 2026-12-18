import { useEffect, useRef, useState } from "react";

/* 3D scale preview for the product spec panels (see specScene.js).
   three.js loads only once the panel comes near the viewport; until the
   first frame is drawn, and if WebGL is unavailable, `fallback` shows instead
   (the previous image or SVG), so the panel is never empty.

   mode: "coilOD" (value = OD in mm) or "wall" (value = wall in mm, drawn to
   scale on a tube of refOD mm); hard picks the straight-tube copper tone.
   The canvas takes no pointer input. */
const SpecPreview3D = ({ mode, value, refOD, hard = false, fallback, className = "" }) => {
  const boxRef = useRef(null);
  const sceneRef = useRef(null);
  const valueRef = useRef(value);
  const [status, setStatus] = useState("idle"); // idle | ready | failed

  // Mount once the panel is near the viewport; pause while off screen.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    let cancelled = false;
    let mounted = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (mounted) {
          sceneRef.current?.setActive(entry.isIntersecting);
          return;
        }
        if (!entry.isIntersecting) return;
        mounted = true;
        import("./specScene.js")
          .then(({ mountSpecScene }) => {
            if (cancelled) return;
            sceneRef.current = mountSpecScene(box, {
              mode,
              value: valueRef.current,
              refOD,
              hard,
              animate: !reduceMotion,
            });
            requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && setStatus("ready")));
          })
          .catch(() => !cancelled && setStatus("failed"));
      },
      { rootMargin: "200px" },
    );
    io.observe(box);
    return () => {
      cancelled = true;
      io.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [mode, refOD, hard]);

  // Slider changes reshape the model in place.
  useEffect(() => {
    valueRef.current = value;
    sceneRef.current?.update(value);
  }, [value]);

  return (
    <div className={`relative h-full w-full ${className}`}>
      {status !== "ready" && (
        <div className="absolute inset-0 flex items-center justify-center">{fallback}</div>
      )}
      <div
        ref={boxRef}
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity duration-500 ${status === "ready" ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
};

export default SpecPreview3D;
