/* Google Analytics 4. Off unless VITE_GA_ID is set at build time, so local and
   test copies never send data. Set it in Vercel for Production only.

   Never pass a name, phone, email or message to track(). GA's own "outbound
   click" event also records the full address of any external link, so links to
   WhatsApp must not carry customer details in their href: see whatsappLink().

   GA counts page changes by itself (Enhanced measurement, on by default), and
   PDF downloads too, so neither is sent from here. */
const GA_ID = import.meta.env.VITE_GA_ID;
const SALES_WHATSAPP = "919819134044";

// Places where visitors must agree before analytics cookies: EU/EEA, UK, Switzerland.
const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IS", "IT",
  "LI", "LV", "LT", "LU", "MT", "NL", "NO", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH",
];

let on = false;

function gtag() {
  // Google's script only accepts the `arguments` object here, not an array.
  window.dataLayer.push(arguments);
}

/** Records one action, e.g. track("generate_lead", { form: "enquiry" }). */
export const track = (name, params = {}) => {
  if (on) gtag("event", name, params);
};

/** Link props that open WhatsApp with a private message kept out of the href. */
export const whatsappLink = (url) => ({
  href: url.split("?")[0],
  onClick: (e) => {
    e.preventDefault();
    window.open(url, "_blank", "noopener,noreferrer");
  },
});

const trackContactClick = (e) => {
  const link = e.target.closest?.("a[href]");
  if (!link) return;
  const href = link.href;
  const isWhatsApp = /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href) && href.includes(SALES_WHATSAPP);
  const method = isWhatsApp ? "whatsapp" : href.startsWith("tel:") ? "call" : href.startsWith("mailto:") ? "email" : null;
  if (method) track(`${method}_click`, { page_path: window.location.pathname });
};

export const startAnalytics = () => {
  if (!GA_ID || on || window.location.pathname.startsWith("/admin")) return;
  on = true;
  window.dataLayer = window.dataLayer || [];

  const ads = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  gtag("consent", "default", { ...ads, analytics_storage: "granted" });
  gtag("consent", "default", { ...ads, analytics_storage: "denied", region: CONSENT_REGIONS });
  gtag("js", new Date());
  gtag("config", GA_ID, { allow_google_signals: false });

  // Capture phase, so a link that handles its own click is still counted.
  document.addEventListener("click", trackContactClick, true);

  // After the page has loaded, so it never competes with the page itself.
  const load = () => {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
  };
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load, { once: true });
};
