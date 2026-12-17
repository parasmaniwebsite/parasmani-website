import { useEffect, useRef, useState } from "react";

/* Product page block: a copper tube or pancake coil in 3D that the visitor can
   drag to rotate.

   Page speed: three.js (~150 KB gzip) is NOT in the page bundle. It is pulled
   in by a dynamic import only once this block comes within 300px of the
   screen, and the render loop pauses whenever the block is off screen. The
   prerendered HTML carries the heading and text; the canvas is browser-only.
   If WebGL is unavailable the block keeps its text and shows a note instead.

   model: "tube" | "coil" */
const ProductViewer3D = ({ model = "tube", title, intro }) => {
  const boxRef = useRef(null);
  const [near, setNear] = useState(false);
  const [status, setStatus] = useState("loading"); // loading | ready | failed
  const sceneRef = useRef(null);
  // Yellow end caps: on for the coil (as shipped in the photo), off for the
  // straight tube so the open bore shows first.
  const [caps, setCaps] = useState(model === "coil");
  const capsRef = useRef(caps);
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

  // Load only when the block approaches the viewport.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return undefined;
    const el = boxRef.current;
    let scene = null;
    let visibility = null;
    let cancelled = false;

    import("./copperScene.js")
      .then(({ mountCopperScene }) => {
        if (cancelled) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene = mountCopperScene(el, { model, autoRotate: !reduceMotion, caps: capsRef.current });
        sceneRef.current = scene;
        setStatus("ready");
        // Pause rendering while off screen.
        visibility = new IntersectionObserver(([entry]) => scene.setActive(entry.isIntersecting));
        visibility.observe(el);
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });

    return () => {
      cancelled = true;
      visibility?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [near, model]);

  return (
    <section className="w-full bg-white py-15 md:py-24">
      <div className="mx-auto max-w-[1140px] px-6 md:px-12">
        <div className="mb-8 text-left md:mb-10">
          <span className="eyebrow-2 mb-1 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">
            View in 3D
          </span>
          <h2 className="h2 tracking-tight text-[#272727]">{title}</h2>
          {intro && <p className="p2 mt-4 max-w-[760px] font-albert text-[#4B5563]">{intro}</p>}
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-[radial-gradient(circle_at_50%_40%,#FFFFFF_0%,#F3F1EE_70%)]">
          <div ref={boxRef} className="h-[340px] w-full cursor-grab active:cursor-grabbing sm:h-[420px] lg:h-[480px]" />

          {status !== "ready" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-albert text-[14px] text-[#9CA3AF]">
              {status === "failed" ? "3D view is not available in this browser." : "Loading 3D view…"}
            </div>
          )}

          {status === "ready" && (
            <button
              type="button"
              aria-pressed={caps}
              onClick={toggleCaps}
              className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-[#14204A]/20 bg-white/90 px-3.5 py-2 font-albert text-[13px] text-[#14204A] transition-colors hover:bg-[#F7F4EF]"
            >
              <span
                aria-hidden="true"
                className={`h-3 w-3 rounded-full border ${caps ? "border-[#C9A000] bg-[#F4C20D]" : "border-[#9CA3AF] bg-transparent"}`}
              />
              End caps {caps ? "on" : "off"}
            </button>
          )}

          {status === "ready" && (
            <div className="absolute right-4 top-4 flex flex-col gap-2">
              {[
                ["+", "Zoom in", "in"],
                ["−", "Zoom out", "out"],
              ].map(([sign, label, dir]) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  data-zoom={dir}
                  onClick={handleZoom}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#14204A]/20 bg-white/90 font-albert text-[20px] leading-none text-[#14204A] transition-colors hover:bg-[#F7F4EF]"
                >
                  {sign}
                </button>
              ))}
            </div>
          )}

          {status === "ready" && (
            <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-4 py-1.5 font-albert text-[12px] text-[#4B5563] backdrop-blur-sm">
              Drag to rotate
            </span>
          )}
        </div>
      </div>
    </section>
  );
};

export default ProductViewer3D;
