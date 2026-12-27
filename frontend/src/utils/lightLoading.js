/* True when extra moving pictures should be left out: the visitor has asked for
   less motion or less data, or the connection is very slow. iPhones do not
   report their connection, so there only the motion setting counts. */
export const keepItLight = () => {
  const c = navigator.connection;
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    Boolean(c && (c.saveData || /2g/.test(c.effectiveType || "")))
  );
};

/* Runs fn one time only: once the page has loaded, or `latest` ms after it was
   opened if that takes longer. Returns a function that cancels it. */
export const afterPageLoad = (fn, latest) => {
  let timer;
  const stop = () => {
    clearTimeout(timer);
    window.removeEventListener("load", soon);
  };
  const wait = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      stop(); // on a slow connection the load event is still to come
      fn();
    }, ms);
  };
  const soon = () => wait(200);
  if (document.readyState === "complete") soon();
  else {
    window.addEventListener("load", soon);
    wait(Math.max(200, latest - performance.now()));
  }
  return stop;
};
