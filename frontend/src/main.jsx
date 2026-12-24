import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { rememberReferrer } from "./utils/leadSource";
import { startAnalytics } from "./utils/analytics";
import { preloadPage } from "./pages.jsx";

rememberReferrer();
startAnalytics();

// Pages built by scripts/prerender.js arrive with their own <title>, meta and
// canonical tags marked data-prerender. React adds its own copies as soon as it
// renders (PageMeta, BlogDetail, NotFound), and those update on navigation, so
// drop the static ones first or the stale title would win after the first
// click.
const dropPrerenderedHead = () =>
  document.querySelectorAll("[data-prerender]").forEach((el) => el.remove());

// Deliberately createRoot, not hydrateRoot. The prerendered HTML in #root is for
// crawlers and the first paint; React replaces it with a fresh render, exactly
// as it did before prerendering existed. Hydrating would require every page to
// render identically in Node and in the browser, which localStorage-cached
// site content and window-size checks don't.
const start = () => {
  dropPrerenderedHead();
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
};

// Load this page's code first (see pages.jsx). If that fails, the prerendered
// page simply stays: it is readable and its links work.
preloadPage(window.location.pathname).then(start, (err) => console.error("Page code failed to load:", err));

// Fetch a page's code as soon as someone points at or touches a link to it, so
// it is usually ready by the time they click.
const warmUp = (e) => {
  const link = e.target.closest?.('a[href^="/"]');
  if (link) preloadPage(new URL(link.href).pathname).catch(() => {});
};
["pointerover", "touchstart", "focusin"].forEach((type) =>
  document.addEventListener(type, warmUp, { passive: true }),
);
