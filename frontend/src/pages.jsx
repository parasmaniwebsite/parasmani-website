/**
 * Every public page, each in its own download.
 *
 * Importing them directly put the whole site in one file, so a phone opening
 * one page waited for all of them. The rules that keep this safe:
 *
 *  - main.jsx loads the current page BEFORE React's first render. React
 *    replaces the prerendered HTML, so rendering earlier would blank the page
 *    while its code downloads.
 *  - entry-server.jsx loads all of them first, because renderToString does not
 *    wait for lazy components and would write empty pages.
 *  - `file` lets scripts/prerender.js add a preload tag for the page's code.
 *    It must match the import next to it; the build fails if it does not exist.
 *
 * Adding a public page: add it here, and its entry in seo/pageMeta.js.
 */
import { lazy, useState } from "react";
import { matchPath } from "react-router-dom";
import { REGION_PAGES } from "./pages/regions/regionPages.js";

/** Sent when a visitor has to wait for a page's code: see PageLoader.jsx. */
export const PAGE_WAIT = "page-wait";

const page = (path, file, load, props) => {
  let Loaded = null;
  let pending = null;
  const preload = () => {
    pending ??= load().then(
      (m) => {
        Loaded = m.default;
      },
      (err) => {
        pending = null; // allow another try, e.g. after a dropped connection
        throw err;
      },
    );
    return pending;
  };
  // Reached when a visitor opens the page from another one. If its code is gone
  // (a new version went live while the tab was open), load the address afresh.
  // This cannot loop: a fresh load goes through main.jsx, never through here.
  const Lazy = lazy(async () => {
    // React calls this while it is rendering. Sent right away, the news would
    // join that render and wait for the page too, so let it finish first. If the
    // code has come by then, the page may be up already: nothing to announce.
    if (typeof window !== "undefined") {
      setTimeout(() => {
        if (!Loaded) window.dispatchEvent(new Event(PAGE_WAIT));
      });
    }
    try {
      await preload();
    } catch {
      window.location.reload();
      await new Promise(() => {});
    }
    return { default: Loaded };
  });
  // Chosen once per visit to the page, so it never remounts half way through.
  const Page = () => {
    const [Component] = useState(() => Loaded ?? Lazy);
    return <Component {...props} />;
  };
  return { path, file: `src/pages/${file}`, preload, element: <Page /> };
};

const region = () => import("./pages/regions/RegionPage.jsx");
const estimator = () => import("./pages/CopperEstimator.jsx");

export const PAGES = [
  page("/", "Home.jsx", () => import("./pages/Home.jsx")),
  page("/downloads", "DownloadPage.jsx", () => import("./pages/DownloadPage.jsx")),
  page("/contact", "Contact.jsx", () => import("./pages/Contact.jsx")),
  page("/blogs", "BlogPage.jsx", () => import("./pages/BlogPage.jsx")),
  // Param is a slug; BlogDetail also resolves a raw id so links shared before
  // slugs existed keep working.
  page("/blog/:slug", "BlogDetail.jsx", () => import("./pages/BlogDetail.jsx")),
  page("/about", "AboutUs.jsx", () => import("./pages/AboutUs.jsx")),
  page("/quality", "QualityAndAssurance.jsx", () => import("./pages/QualityAndAssurance.jsx")),
  page("/certifications", "CertificationsAndApprovals.jsx", () => import("./pages/CertificationsAndApprovals.jsx")),
  page("/weight-calculator", "WeightCalculator.jsx", () => import("./pages/WeightCalculator.jsx")),
  page("/copper-tube-size-chart", "CopperTubeSizeChart.jsx", () => import("./pages/CopperTubeSizeChart.jsx")),
  page("/copper-tube-standards", "CopperTubeStandards.jsx", () => import("./pages/CopperTubeStandards.jsx")),
  page("/pressure-calculator", "PressureCalculatorPage.jsx", () => import("./pages/PressureCalculatorPage.jsx")),
  page("/project-estimator", "CopperEstimator.jsx", estimator),
  page("/copper-estimator", "CopperEstimator.jsx", estimator),
  page("/unit-converter", "UnitConverterPage.jsx", () => import("./pages/UnitConverterPage.jsx")),
  page("/tools", "ToolsPage.jsx", () => import("./pages/ToolsPage.jsx")),
  page("/products", "products/ProductMainPage.jsx", () => import("./pages/products/ProductMainPage.jsx")),
  page("/straight-copper-tubes", "products/StraightCopperTube.jsx", () => import("./pages/products/StraightCopperTube.jsx")),
  page("/pancake-copper-coil", "products/PancakeCoil.jsx", () => import("./pages/products/PancakeCoil.jsx")),
  page("/copper-fittings", "products/CopperFittings.jsx", () => import("./pages/products/CopperFittings.jsx")),
  page("/hvac-refrigeration", "industries/HvacRefrigiration.jsx", () => import("./pages/industries/HvacRefrigiration.jsx")),
  page("/medical-gas", "industries/MedicalGas.jsx", () => import("./pages/industries/MedicalGas.jsx")),
  page("/household-fuel-gas", "industries/HouseHoldAndFuelGas.jsx", () => import("./pages/industries/HouseHoldAndFuelGas.jsx")),
  page("/plumbing-water-supply", "industries/PlumbingAndWaterSupply.jsx", () => import("./pages/industries/PlumbingAndWaterSupply.jsx")),
  page("/industrial-process-application", "industries/IndustrialAndProcessApplications.jsx", () => import("./pages/industries/IndustrialAndProcessApplications.jsx")),
  page("/industry", "IndustrymainPage.jsx", () => import("./pages/IndustrymainPage.jsx")),
  ...REGION_PAGES.map((r) => page(r.path, "regions/RegionPage.jsx", region, { path: r.path })),
  page("/privacy-policy", "legal/PrivacyPolicy.jsx", () => import("./pages/legal/PrivacyPolicy.jsx")),
  page("/terms-of-service", "legal/TermsOfService.jsx", () => import("./pages/legal/TermsOfService.jsx")),
];

const NOT_FOUND = page("*", "NotFound.jsx", () => import("./pages/NotFound.jsx"));
export const notFoundElement = NOT_FOUND.element;

/** The page a path opens. Admin screens have their own loading in App.jsx. */
export const pageFor = (pathname) => PAGES.find((p) => matchPath(p.path, pathname)) ?? NOT_FOUND;

export const preloadPage = (pathname) =>
  pathname.startsWith("/admin") ? Promise.resolve() : pageFor(pathname).preload();

/** Build only: see the note at the top. */
export const preloadAllPages = () => Promise.all([...PAGES, NOT_FOUND].map((p) => p.preload()));
