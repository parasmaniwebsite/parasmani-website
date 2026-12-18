import { useEffect, useRef, useState } from "react";

/* 3D scale preview for the product spec panels (see specScene.js).
   three.js loads only once the panel comes near the viewport. `fallback`
   (the previous image or SVG) stays in the page but hidden while the 3D
   loads, so it never flashes up first; it shows only if WebGL is missing,
   loading fails, or the 3D is still not up after a few seconds.

   mode: "coilOD" (value = OD in mm) or "wall" (value = wall in mm, drawn to
   scale on a tube of refOD mm); hard picks the straight-tube copper tone.
   mode "straight": one persistent scene for the straight tube's spec tabs;
   `tab` (od | wall | length | temper) and `values` ({ od, wall, length,
   temper }) drive it,
   and changing tab eases the tube and camera to the new view.
   mode "coil": the same for the pancake coil's tabs (see coilScene.js).
   mode "fittings": the same for the copper fittings' tabs (see
   fittingsScene.js); values are { size, wall, type, inserted }.
   The canvas takes no pointer input. */
const SpecPreview3D = ({ mode, value, refOD, hard = false, tab, values, fallback, className = "" }) => {
  const boxRef = useRef(null);
  const sceneRef = useRef(null);
  const valueRef = useRef(value);
  const straightRef = useRef({ tab, values });
  const [status, setStatus] = useState("idle"); // idle | ready | failed

  // Mount once the panel is near the viewport; pause while off screen.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    let cancelled = false;
    let mounted = false;
    let slowTimer = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (mounted) {
          sceneRef.current?.setActive(entry.isIntersecting);
          return;
        }
        if (!entry.isIntersecting) return;
        mounted = true;
        // No WebGL: show the fallback straight away instead of loading three.js.
        const probe = document.createElement("canvas");
        if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) {
          setStatus("failed");
          return;
        }
        // Very slow load: show the fallback meanwhile (the 3D still takes over
        // once ready).
        slowTimer = setTimeout(() => !cancelled && setStatus((s) => (s === "ready" ? s : "failed")), 6000);
        const load =
          mode === "straight"
            ? import("./straightScene.js").then(({ mountStraightScene }) =>
                mountStraightScene(box, { ...straightRef.current, animate: !reduceMotion }),
              )
            : mode === "coil"
              ? import("./coilScene.js").then(({ mountCoilScene }) =>
                  mountCoilScene(box, { ...straightRef.current, animate: !reduceMotion }),
                )
              : mode === "fittings"
                ? import("./fittingsScene.js").then(({ mountFittingsScene }) =>
                    mountFittingsScene(box, { ...straightRef.current, animate: !reduceMotion }),
                  )
                : import("./specScene.js").then(({ mountSpecScene }) =>
                mountSpecScene(box, { mode, value: valueRef.current, refOD, hard, animate: !reduceMotion }),
              );
        load
          .then((scene) => {
            if (cancelled) {
              scene.dispose();
              return;
            }
            sceneRef.current = scene;
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                if (cancelled) return;
                clearTimeout(slowTimer);
                setStatus("ready");
              }),
            );
          })
          .catch(() => !cancelled && setStatus("failed"));
      },
      { rootMargin: "200px" },
    );
    io.observe(box);
    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
      io.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [mode, refOD, hard]);

  // Slider changes reshape the model in place.
  const persistent = mode === "straight" || mode === "coil" || mode === "fittings";
  useEffect(() => {
    if (persistent) return;
    valueRef.current = value;
    sceneRef.current?.update(value);
  }, [persistent, value]);
  // values is a new object each render; compare it by content.
  const valuesKey = JSON.stringify(values ?? {});
  useEffect(() => {
    if (!persistent) return;
    straightRef.current = { tab, values: JSON.parse(valuesKey) };
    sceneRef.current?.update(straightRef.current);
  }, [persistent, tab, valuesKey]);

  return (
    <div className={`relative h-full w-full ${className}`}>
      {status !== "ready" && (
        <div
          className={`absolute inset-0 flex items-center justify-center ${status === "failed" ? "" : "invisible"}`}
        >
          {fallback}
        </div>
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
