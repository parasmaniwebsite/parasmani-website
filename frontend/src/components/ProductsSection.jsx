import { useEffect, useRef, useState } from "react";
import { GoArrowRight } from "react-icons/go";
import straightTubes from "../assets/homePage/straight-tubes.webp";
import pancakeCoils from "../assets/homePage/pancake-coils.webp";
import pancakeCoilsSmall from "../assets/homePage/pancake-coils-800.webp";
import copperFittings from "../assets/homePage/copper-fittings.webp";
import { useNavigate } from "react-router-dom";
import AskAISection from "./AskAISection";

/* Each card has a line drawing of its photo, which draws itself (index.css,
   .line-drawing) while the card is lit: under a mouse, or on phones once, when
   the card comes into view. The drawings are traced from the photos on the same
   canvas, so both need the same size and position: a new photo needs a new
   drawing. They are put in the page as SVG, because a picture can't be told
   when to start, and load only when the cards are near. */
const CARDS = [
  {
    title: "Straight Copper Tubes",
    text: "Seamless, high-precision copper tubes drawn to tight tolerances for HVAC/R, Medical Gas and Industrial applications.",
    path: "/straight-copper-tubes",
    photo: { src: straightTubes },
    lines: () => import("../assets/homePage/straight-tubes-lines.svg?raw"),
    lit: "bg-[#1A274E]",
  },
  {
    title: "Pancake Copper Coils",
    text: "Soft annealed coils engineered for modern HVAC and refrigeration systems.",
    path: "/pancake-copper-coil",
    photo: {
      src: pancakeCoils,
      srcSet: `${pancakeCoilsSmall} 800w, ${pancakeCoils} 1094w`,
      sizes: "(max-width: 767px) 266px, 440px",
    },
    lines: () => import("../assets/homePage/pancake-coils-lines.svg?raw"),
    lit: "bg-[#1B264F]",
  },
  {
    title: "Copper Fittings",
    text: "Precision-crafted fittings for secure, leak proof joints in HVAC/R and plumbing installations.",
    path: "/copper-fittings",
    photo: { src: copperFittings },
    lines: () => import("../assets/homePage/copper-fittings-lines.svg?raw"),
    lit: "bg-[#17244D]",
  },
];

const CARD_HEIGHT = 450;
const SETTLE = 350; // ms in view before a phone card starts, so scrolling past doesn't set it off
const PLAY = 4200; // ms it stays lit: about 1.5s of drawing, then time to read the text

const ProductCard = ({ title, text, path, photo, lines, lit }) => {
  const navigate = useNavigate();
  const card = useRef(null);
  const [drawing, setDrawing] = useState("");
  const [hovered, setHovered] = useState(false);
  const [playing, setPlaying] = useState(false);
  const on = Boolean(drawing) && (hovered || playing);

  useEffect(() => {
    let gone = false;
    const near = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        near.disconnect();
        lines().then(
          (m) => !gone && setDrawing(m.default),
          () => {}, // no drawing: the card simply keeps its photo
        );
      },
      { rootMargin: "600px 0px" },
    );
    near.observe(card.current);
    return () => {
      gone = true;
      near.disconnect();
    };
  }, [lines]);

  // No mouse: play once, the first time the card stands in view.
  useEffect(() => {
    if (!drawing || !window.matchMedia("(hover: none)").matches) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let timer;
    const view = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        clearTimeout(timer);
        if (!isIntersecting) return;
        // Tablets show the three side by side: one after the other.
        const column = Math.floor(card.current.offsetLeft / card.current.offsetWidth);
        const wait = SETTLE + column * 500;
        timer = setTimeout(() => {
          view.disconnect();
          setPlaying(true);
          timer = setTimeout(() => setPlaying(false), PLAY);
        }, wait);
      },
      { threshold: Math.min(0.85, (0.8 * window.innerHeight) / CARD_HEIGHT) },
    );
    view.observe(card.current);
    return () => {
      clearTimeout(timer);
      view.disconnect();
    };
  }, [drawing]);

  return (
    <div
      ref={card}
      onClick={() => navigate(path)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative flex h-[450px] cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[20px] border pb-[18px] transition-all duration-500 ease-in-out ${
        on ? `border-transparent shadow-[0_20px_50px_rgba(24,37,77,0.25)] ${lit}` : "border-[#C68345] bg-white"
      }`}
    >
      <div className="relative z-10 mb-6 flex w-full flex-1 items-center justify-center overflow-hidden">
        <img
          {...photo}
          loading="lazy"
          alt={title}
          className={`absolute h-full max-h-[440px] w-full object-contain transition-opacity duration-400 ease-in-out ${
            on ? "opacity-0" : "opacity-100"
          }`}
        />
        {drawing && (
          <div
            aria-hidden="true"
            className={`line-drawing absolute h-full max-h-[440px] w-full transition-opacity duration-400 ease-in-out [&>svg]:h-full [&>svg]:w-full ${
              on ? "is-on opacity-100" : "opacity-0"
            }`}
            dangerouslySetInnerHTML={{ __html: drawing }}
          />
        )}
      </div>
      <div className="relative z-10 flex min-h-[75px] w-full flex-col items-center justify-center overflow-hidden">
        <h3
          className={`absolute transform text-center font-albert text-[16px] font-[240] tracking-wide text-[#19234D] transition-all duration-500 ease-in-out ${
            on ? "-translate-y-12 opacity-0" : "translate-y-0 opacity-100"
          }`}
        >
          {title}
        </h3>
        <p
          className={`absolute transform px-2 text-center font-albert text-[12px] font-light leading-relaxed text-white transition-all duration-500 ease-in-out ${
            on ? "translate-y-0 opacity-90" : "translate-y-12 opacity-0"
          }`}
        >
          {text}
        </p>
      </div>
    </div>
  );
};

const ProductsSection = () => {
  const nav = useNavigate();
  const navigate = useNavigate();

  return (
    <section
      id="products"
      className="bg-white pt-[50px] pb-0 px-6 md:px-10 select-none mt-15"
    >
      <div className="max-w-[1166px] mx-auto">
        {/* Header Section */}
        <div className="mb-[48px] flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between sm:gap-10">
          <div className="w-full max-w-[545px]">
            <span className="eyebrow-2 mt-4 mb-[14px] block font-albert uppercase leading-none tracking-[0.3em] text-[#C43A26]">
              Engineered for Absolute Reliability
            </span>
            <h2 className="h2 leading-[1.1] tracking-normal text-[#272727]">
              Our Products
            </h2>
          </div>

          <button
            onClick={() => nav("/straight-copper-tubes")}
            className="b2 group flex h-[46px] w-fit shrink-0 items-center gap-6 rounded-full bg-[#19234D] px-[34px] text-white transition-all hover:bg-[#1E2749] sm:mt-[18px]"
          >
            <span className="font-albert b2 font-normal leading-none">
              Know More
            </span>
            <GoArrowRight
              size={22}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-[40px]">
          {CARDS.map((card) => (
            <ProductCard key={card.path} {...card} />
          ))}
        </div>

        {/* Footer Text */}
        <p className="font-albert text-[14px] text-[#272727] opacity-80 mb-[100px]">
          Copper tubes, coils and fittings built for the applications that
          matter.
        </p>

        <AskAISection />

        {/* CTA Section */}
        <div className="mx-[calc(50%-50vw)] mt-[90px] bg-[#17234F] px-6 py-[70px] md:py-[100px]">
          <div className="mx-auto flex max-w-[1270px] flex-col items-center justify-between overflow-hidden rounded-[40px] bg-[#4D5A7E] px-6 py-[42px]  sm:px-10 md:rounded-[100px] md:px-[70px] lg:flex-row  lg:px-[90px] lg:py-[48px]">
            <div className="max-w-[590px] text-center lg:text-left">
              <span className="eyebrow-2 mb-3 block font-albert uppercase leading-none tracking-[0.3em] text-[#F8CB9A]">
                FREE
              </span>
              <h2 className="h2 mb-4 leading-[1.1] tracking-normal text-white">
                Calculate Before You Order
              </h2>
              <p className="p2 font-albert font-normal leading-[1.4] tracking-normal text-white/90">
                Estimate copper tube weight, pressure rating, and material
                requirements instantly using Parasmani Engineering Tools.
              </p>
            </div>

            <div className="mt-10 flex w-full flex-col items-center gap-4 sm:w-auto sm:flex-row lg:mt-0">
              <button
                onClick={() => navigate("/tools")}
                className="b2 h-[52px] w-full max-w-[222px] rounded-full border border-white font-normal leading-none tracking-normal text-white transition-colors hover:bg-white/10 sm:w-[222px]"
              >
                Explore All Tools
              </button>
              <button
                onClick={() => navigate("/weight-calculator")}
                className="b2 h-[52px] w-full max-w-[222px] rounded-full bg-[#D58D43] font-normal leading-none tracking-normal text-white shadow-lg shadow-[#00000030] transition-all hover:bg-[#C67D55] sm:w-[222px]"
              >
                Calculate Weight
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductsSection;
