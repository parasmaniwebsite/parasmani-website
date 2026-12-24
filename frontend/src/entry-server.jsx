/**
 * Build-time renderer. Not shipped to browsers.
 *
 * `vite build --ssr src/entry-server.jsx` compiles this for Node, and
 * scripts/prerender.js calls render() once per public route to write that
 * route's HTML file. See the comment at the top of that script. It must await
 * preloadAllPages() first: renderToString does not wait for lazy pages.
 */
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App.jsx";
import { setPrerenderData } from "./seo/prerenderData.js";

export { pageMeta } from "./seo/pageMeta.js";
export { pageFor, preloadAllPages } from "./pages.jsx";

export const render = (url, data = null) => {
  setPrerenderData(data);
  try {
    return renderToString(
      <StaticRouter location={url}>
        <App />
      </StaticRouter>,
    );
  } finally {
    setPrerenderData(null);
  }
};
