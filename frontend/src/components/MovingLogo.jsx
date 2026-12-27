import { useEffect, useState } from "react";
import still from "../assets/logo-still.webp";
import moving from "../assets/logo-moving.webp";
import { afterPageLoad, keepItLight } from "../utils/lightLoading";

/* The menu bar logo. It is a moving picture, not a <video>: iPhones hold videos
   back (always in Low Power Mode) and put a play button over them, which they
   never do to a picture. The still logo is there from the first paint; the
   moving one, whose first frame is the same logo, is laid over it after the
   page has loaded. It is drawn from the site's own 3D products: see CLAUDE.md. */
const MovingLogo = () => {
  const [move, setMove] = useState(false);

  useEffect(() => afterPageLoad(() => setMove(!keepItLight()), 6000), []);

  return (
    <span className="relative block h-[48px] w-[128px]">
      {/* Stays underneath: the moving one is not see-through, so nothing shows
          double, and there is no gap while it loads. */}
      <img src={still} alt="" width="384" height="144" className="h-full w-full" />
      {move && <img src={moving} alt="" width="288" height="108" className="absolute inset-0 h-full w-full" />}
    </span>
  );
};

export default MovingLogo;
