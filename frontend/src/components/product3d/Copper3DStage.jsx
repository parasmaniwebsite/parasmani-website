import { useEffect, useRef, useState } from "react";
import Watermark from "./Watermark";

/* A copper tube or pancake coil in 3D, filling its parent, with small
   controls: end caps on/off, zoom in/out, and a "Drag to rotate" hint.

   three.js (~150 KB gzip) is not in the page bundle: it is pulled in by a
   dynamic import only when `load` turns true, and rendering pauses while the
   stage is off screen. `onReady` fires once the first frames are drawn, so a
   caller can cross-fade from a photo without a blank moment.

   model: "tube" | "coil" | "fittings" (all six fitting types in a row, no
   end caps toggle); distanceScale < 1 frames the model larger. */
const Copper3DStage = ({ model = "tube", load = true, onReady, onFail, hint = true, distanceScale = 1 }) => {
  const boxRef = useRef(null);
  const sceneRef = useRef(null);
  const [status, setStatus] = useState("loading"); // loading | ready | failed
  // Yellow end caps: on by default for both, as the tubes are shipped; the
  // toggle takes them off to show the open bore.
  const [caps, setCaps] = useState(true);
  const capsRef = useRef(caps);
  const onReadyRef = useRef(onReady);
  const onFailRef = useRef(onFail);
  useEffect(() => {
    onReadyRef.current = onReady;
    onFailRef.current = onFail;
  });

  const toggleCaps = () => {
    const next = !capsRef.current;
    capsRef.current = next;
    setCaps(next);
    sceneRef.current?.setCaps(next);
  };
  const handleZoom = (e) => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (e.currentTarget.dataset.zoom === "in") scene.zoomIn();
    else scene.zoomOut();
  };

  useEffect(() => {
    if (!load) return undefined;
    const el = boxRef.current;
    let scene = null;
    let visibility = null;
    let cancelled = false;
    let raf = 0;

    Promise.all([import("./copperScene.js"), model === "fittings" ? import("./fittingsScene.js") : null])
      .then(([{ mountCopperScene }, fittings]) => {
        if (cancelled) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene = mountCopperScene(el, {
          model,
          autoRotate: !reduceMotion,
          caps: capsRef.current,
          distanceScale,
          build: fittings?.buildFittingsSet,
        });
        sceneRef.current = scene;
        // Pause rendering while off screen.
        visibility = new IntersectionObserver(([entry]) => scene.setActive(entry.isIntersecting));
        visibility.observe(el);
        // Report ready after two frames, once something is actually drawn.
        raf = requestAnimationFrame(() => {
          raf = requestAnimationFrame(() => {
            if (cancelled) return;
            setStatus("ready");
            onReadyRef.current?.();
          });
        });
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("failed");
        onFailRef.current?.();
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      visibility?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [load, model, distanceScale]);

  const pill =
    "rounded-full border border-[#14204A]/20 bg-white/90 font-albert text-[#14204A] transition-colors hover:bg-[#F7F4EF]";

  return (
    <div className="relative h-full w-full">
      {status === "ready" && <Watermark className="left-5 top-2" />}
      <div ref={boxRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {status === "failed" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-albert text-[14px] text-[#9CA3AF]">
          3D view is not available in this browser.
        </div>
      )}

      {status === "ready" && (
        <>
          {model !== "fittings" && (
          <button
            type="button"
            aria-pressed={caps}
            onClick={toggleCaps}
            className={`absolute bottom-4 left-4 flex items-center gap-2 px-3.5 py-2 text-[13px] ${pill}`}
          >
            <span
              aria-hidden="true"
              className={`h-3 w-3 rounded-full border ${caps ? "border-[#C9A000] bg-[#F4C20D]" : "border-[#9CA3AF] bg-transparent"}`}
            />
            End caps {caps ? "on" : "off"}
          </button>
          )}

          <div className="absolute bottom-4 right-4 flex gap-2">
            {[
              ["−", "Zoom out", "out"],
              ["+", "Zoom in", "in"],
            ].map(([sign, label, dir]) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                data-zoom={dir}
                onClick={handleZoom}
                className={`flex h-9 w-9 items-center justify-center text-[20px] leading-none ${pill}`}
              >
                {sign}
              </button>
            ))}
          </div>

          {hint && (
            <span className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/80 px-4 py-1.5 font-albert text-[12px] text-[#4B5563] backdrop-blur-sm">
              Drag to rotate
            </span>
          )}
        </>
      )}
    </div>
  );
};

export default Copper3DStage;
