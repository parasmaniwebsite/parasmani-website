import logo from "../../assets/parasmani-logo.webp";

/* Small Parasmani logo in a corner of a 3D view, so screenshots and screen
   recordings of the model carry the brand. Position it with `className`. */
const Watermark = ({ className = "" }) => (
  <img
    src={logo}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`pointer-events-none absolute z-10 w-[64px] select-none opacity-90 sm:w-[84px] ${className}`}
  />
);

export default Watermark;
