import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { rememberReferrer } from "./utils/leadSource";
import { startAnalytics } from "./utils/analytics";

rememberReferrer();
startAnalytics();

// Pages built by scripts/prerender.js arrive with their own <title>, meta and
// canonical tags marked data-prerender. React adds its own copies as soon as it
// renders (PageMeta, BlogDetail, NotFound), and those update on navigation, so
// drop the static ones first or the stale title would win after the first
// click.
document.querySelectorAll("[data-prerender]").forEach((el) => el.remove());

// Deliberately createRoot, not hydrateRoot. The prerendered HTML in #root is for
// crawlers and the first paint; React replaces it with a fresh render, exactly
// as it did before prerendering existed. Hydrating would require every page to
// render identically in Node and in the browser, which localStorage-cached
// site content and window-size checks don't.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
