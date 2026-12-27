import { useEffect, useRef, useState } from "react";

/* Standards card: the logo in front, the name of the standard behind.

   Each card watches itself rather than the whole section. On a phone the
   section is several screens tall, so a flip shared by all the cards was over
   before the visitor reached most of them. Pointing with a mouse shows the
   other side; without a mouse, a tap does. */
const FlipCard = ({ logo, name, title, subtitle, className = "w-full" }) => {
  const card = useRef(null);
  const [reached, setReached] = useState(false);
  const [tapped, setTapped] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio > 0.95) setReached(true);
        else if (!entry.isIntersecting) {
          setReached(false);
          setTapped(false);
        }
      },
      // Turns once the card is clear of the bottom fifth of the screen.
      { threshold: [0, 0.96], rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(card.current);
    return () => observer.disconnect();
  }, []);

  const tap = () => {
    if (window.matchMedia("(hover: none)").matches) setTapped((t) => !t);
  };

  return (
    <div ref={card} onClick={tap} className={`group h-[116px] cursor-pointer [perspective:1000px] ${className}`}>
      <div
        className={`relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] ${
          reached !== tapped
            ? "[transform:rotateX(180deg)] group-hover:[transform:rotateX(360deg)]"
            : "[transform:rotateX(0deg)] group-hover:[transform:rotateX(180deg)]"
        }`}
      >
        <div className="absolute inset-0 flex items-center justify-center rounded-[14px] bg-[#5E677F] p-6 [backface-visibility:hidden]">
          <img
            src={logo}
            alt={name}
            loading="lazy"
            className="h-full w-full max-w-[110px] object-contain opacity-95 brightness-0 invert"
          />
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[14px] border border-[#E2E6EC] bg-white px-4 shadow-sm [backface-visibility:hidden] [transform:rotateX(180deg)]">
          <h3 className="mb-1.5 font-albert text-[17px] font-medium tracking-wide text-[#646C88]">{title}</h3>
          <p className="max-w-[240px] text-center font-albert text-[11.5px] font-medium leading-normal text-[#646C88]">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
};

export default FlipCard;
