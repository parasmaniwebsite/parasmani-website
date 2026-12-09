/**
 * Data a page was prerendered with (blog posts), so it can show that content
 * straight away instead of a loading skeleton.
 *
 * During the build, scripts/prerender.js calls setPrerenderData() before it
 * renders each blog page. It also writes the same data into that page as
 * <script id="__prerender_data" type="application/json">, which is where the
 * browser reads it from.
 *
 * Only the first page a visitor lands on carries data. Pages reached by
 * clicking around find nothing here and fetch as they always have. Callers
 * must still fetch fresh data either way: the embedded copy is only as new as
 * the last deploy.
 */

let serverData = null;

/** Build-time only: the data for the page about to be rendered. */
export const setPrerenderData = (data) => {
  serverData = data;
};

let browserData;

const readBrowserData = () => {
  if (browserData !== undefined) return browserData;
  browserData = null;
  try {
    const el = document.getElementById("__prerender_data");
    if (el) browserData = JSON.parse(el.textContent);
  } catch {
    /* malformed or missing: behave as if nothing was embedded */
  }
  return browserData;
};

export const getPrerenderData = () => {
  if (typeof document === "undefined") return serverData;
  return readBrowserData();
};
