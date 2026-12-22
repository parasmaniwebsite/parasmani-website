/* Where an enquiry came from: the page the form was sent on, and the site or
   campaign that first brought the visitor. Kept for this browser tab only and
   sent only when the visitor submits a form. */
const KEY = "leadReferrer";

export const rememberReferrer = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const campaign = ["utm_source", "utm_medium", "utm_campaign"].map((k) => params.get(k)).filter(Boolean).join(" / ");
    // A campaign link always counts; otherwise the first visit in this tab wins.
    if (!campaign && sessionStorage.getItem(KEY)) return;
    let host = "";
    if (document.referrer) {
      const from = new URL(document.referrer).hostname;
      if (from !== window.location.hostname) host = from;
    }
    sessionStorage.setItem(KEY, (campaign || host).slice(0, 300));
  } catch {
    /* storage blocked: the enquiry is simply sent without it */
  }
};

export const leadSource = () => {
  let referrer;
  try {
    referrer = sessionStorage.getItem(KEY) || undefined;
  } catch {
    /* storage blocked */
  }
  return { page: window.location.pathname.slice(0, 300), referrer };
};
