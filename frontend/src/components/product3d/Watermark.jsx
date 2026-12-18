import logo from "../../assets/parasmani-logo-stacked.webp";

/* Small Parasmani logo in a corner of a 3D view, so screenshots and screen
   recordings of the model carry the brand. Position it with `className`. */
const Watermark = ({ className = "" }) => (
  <img
    src={logo}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`pointer-events-none absolute z-10 w-[110px] select-none opacity-95 sm:w-[150px] ${className}`}
  />
);

export default Watermark;
