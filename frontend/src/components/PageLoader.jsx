import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import CopperLoader from "./CopperLoader.jsx";
import { PAGE_WAIT } from "../pages.jsx";

/* The loading sign between pages. React keeps the old page up until the new
   one's code arrives, so on a slow connection a click looked as if it had done
   nothing. The old page still stays for a normal load; on a slow one the sign
   covers it, under the menu bar. It goes as soon as any page opens. */
const PageLoader = () => {
  const { key } = useLocation();
  const shown = useRef(key);
  const [waitingFrom, setWaitingFrom] = useState(null);

  useEffect(() => {
    shown.current = key;
  }, [key]);

  useEffect(() => {
    const onWait = () => setWaitingFrom(shown.current);
    window.addEventListener(PAGE_WAIT, onWait);
    return () => window.removeEventListener(PAGE_WAIT, onWait);
  }, []);

  return waitingFrom === key ? <CopperLoader signClassName="fixed inset-0 z-40 bg-white" /> : null;
};

export default PageLoader;
