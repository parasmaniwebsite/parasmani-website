/* Page side of render.mjs: path traces one look and posts the linear picture. */
import * as THREE from "three/webgpu";
import { WebGPUPathTracer, OIDNDenoiser } from "three-gpu-pathtracer/src/webgpu/index.js";
import { initUNetFromURL } from "oidn-webgpu/dist/oidn.js";
import weights from "oidn-weights/rt_hdr_calb_cnrm.tza?url";
import { LOOKS } from "./scenes.js";

const post = (path, body) => fetch(path, { method: "POST", body });
const log = (...a) => post("/__log", a.join(" "));
addEventListener("unhandledrejection", (e) => post("/__done", `rejected: ${e.reason?.stack || e.reason}`));
addEventListener("error", (e) => post("/__done", `error: ${e.message}`));

const q = new URLSearchParams(location.search);
const [w, h, n] = ["w", "h", "n"].map((k) => Number(q.get(k)));

try {
  const renderer = new THREE.WebGPURenderer({ antialias: false });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.NoToneMapping;
  await renderer.init();
  document.body.append(renderer.domElement);
  const t0 = performance.now();
  const { scene, camera, bounces = 7 } = await LOOKS[q.get("look")]({ aspect: w / h, tall: w < h });
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  await log(`scene ${Math.round(performance.now() - t0)} ms`);

  const tracer = new WebGPUPathTracer(renderer);
  tracer.maxBounces = bounces;
  tracer.maxSamples = n;
  tracer.dynamicLowRes = false;
  tracer.renderDelay = 0;
  tracer.fadeDuration = 0;
  tracer.minSamples = 1;
  tracer.setDenoiser(new OIDNDenoiser({ initUNetFromURL, auxWeightsUrl: weights }));
  let stage = "";
  tracer.addEventListener("progress", (e) => {
    const s = `${e.stage} ${e.progress === null ? "" : Math.floor(e.progress * 5) * 20}%`;
    if (s !== stage) log(`${Math.round((performance.now() - t0) / 1000)} s: ${s}`);
    stage = s;
  });
  let ended = false;
  tracer.addEventListener("complete", () => {
    ended = true;
  });
  await tracer.setScene(scene, camera);
  while (!ended) {
    tracer.renderSample();
    await new Promise((r) => setTimeout(r, 0));
  }
  const target = new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  tracer.renderTo(target, { output: "beauty" });
  const half = await renderer.readRenderTargetPixelsAsync(target, 0, 0, w, h);
  const px = new Float32Array(2 + w * h * 3);
  px[0] = w;
  px[1] = h;
  const stride = half.length / h; // rows may be padded
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      for (let c = 0; c < 3; c += 1) {
        const v = half[y * stride + x * 4 + c];
        px[2 + (y * w + x) * 3 + c] = half instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat(v) : v;
      }
    }
  }
  await post("/__raw", px.buffer);
  await post("/__done");
} catch (e) {
  await post("/__done", String(e.stack || e));
}
