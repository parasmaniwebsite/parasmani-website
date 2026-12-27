import { useEffect, useRef, useState } from "react";
import CopperLoader from "../CopperLoader";
import Watermark from "./Watermark";

/* A copper tube or pancake coil in 3D, filling its parent, with small
   controls: end caps on/off, zoom in/out, and a "Drag to rotate" hint.

   three.js (~150 KB gzip) is not in the page bundle: it is pulled in by a
   dynamic import only when `load` turns true, and rendering pauses while the
   stage is off screen. `onReady` fires once the first frames are drawn, so a
   caller can cross-fade from a photo without a blank moment.

   model: "tube" | "coil" | "fittings" (all six fitting types in a line, the
   chosen one large in the middle, picked by tapping it or with the buttons
   below; no end caps toggle);
   distanceScale < 1 frames the model larger. */
const FITTINGS = [
  ["elbow90", "90° Elbow"],
  ["elbow45", "45° Elbow"],
  ["coupling", "Coupling"],
  ["reducer", "Reducer"],
  ["tee", "Equal Tee"],
  ["ubend", "U Bend"],
];
const Copper3DStage = ({ model = "tube", load = true, onReady, onFail, hint = true, distanceScale = 1 }) => {
  const boxRef = useRef(null);
  const sceneRef = useRef(null);
  const [status, setStatus] = useState("loading"); // loading | ready | failed
  // Yellow end caps: on by default for both, as the tubes are shipped; the
  // toggle takes them off to show the open bore.
  const [caps, setCaps] = useState(true);
  const [fitting, setFitting] = useState(FITTINGS[0][0]);
  const pickFitting = (id) => {
    setFitting(id);
    sceneRef.current?.select?.(id);
  };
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

    const loader =
      model === "fittings"
        ? import("./fittingsScene.js").then(({ mountFittingsViewer }) => (opts) =>
            mountFittingsViewer(el, { type: FITTINGS[0][0], autoRotate: opts.autoRotate, onPick: setFitting }),
          )
        : import("./copperScene.js").then(({ mountCopperScene }) => (opts) => mountCopperScene(el, opts));
    loader
      .then((mount) => {
        if (cancelled) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene = mount({
          model,
          autoRotate: !reduceMotion,
          caps: capsRef.current,
          distanceScale,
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

      {status === "loading" && <CopperLoader className="pointer-events-none absolute inset-0" />}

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

          {model === "fittings" && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-xl">
              <div className="bg-[#F6ECE3] p-2 sm:p-3 rounded-2xl grid grid-cols-3 md:grid-cols-6 gap-1">
                {FITTINGS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => pickFitting(id)}
                    aria-pressed={fitting === id}
                    className={`py-2 px-1 rounded-xl font-albert text-[12px] sm:text-[13px] font-medium whitespace-nowrap transition-all duration-200 ${fitting === id
                      ? "bg-white text-[#231F20] shadow-sm border border-[#C68344]"
                      : "text-[#6E645E] hover:bg-white/40 border border-transparent"
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={`absolute right-4 flex gap-2 ${model === "fittings" ? "bottom-[150px] md:bottom-[104px]" : "bottom-4"}`}>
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
              {model === "fittings" ? "Tap a fitting, drag to rotate" : "Drag to rotate"}
            </span>
          )}
        </>
      )}
    </div>
  );
};

export default Copper3DStage;
