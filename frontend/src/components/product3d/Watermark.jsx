import logo from "../../assets/parasmani-logo.webp";

/* Faint Parasmani logo behind a 3D view, so screenshots and screen
   recordings of the model carry the brand. The canvas is transparent, so the
   logo shows through behind the copper. */
const Watermark = ({ className = "" }) => (
  <img
    src={logo}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`pointer-events-none absolute left-1/2 top-1/2 w-[55%] max-w-[420px] -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.07] ${className}`}
  />
);

export default Watermark;
