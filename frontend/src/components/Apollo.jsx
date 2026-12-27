import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect, useRef } from "react";

const testimonials = [
  {
    title: "Rajesh P, MD, Reacon Engineers — Daikin Authorised Dealer, Kerala",
    text: "We have been using Parasmani's PTP K-Series Copper Tubes for our VRF/VRV projects and found them to perform exceptionally well during pressure testing and commissioning. The consistent quality has given us leak-free installations and reliable system performance.",
  },
  {
    title: "Rupesh Manubhai Patel, Proprietor, Aarav Enterprise — Central Medical Gas Pipeline Systems, Gujarat",
    text: "Parasmani Medical Grade Copper Tubes and Fittings have met our expectations in terms of quality, cleanliness, and dimensional accuracy. They have been suitable for critical medical gas installations and performed satisfactorily during installation and testing.",
  },
  {
    title: "Parijat Ghosh, Director, Mechelectric Hub Enterprise Private Limited, Kolkata",
    text: "We have found Parasmani's products to be of consistent quality with excellent finish, resulting in positive feedback and repeat orders from our customers. Their dependable supply has made them a preferred brand in our product portfolio.",
  },
  {
    title: "Mehul Vohera, Proprietor, Madhukar Impex, Maharashtra",
    text: "Parasmani's copper tubes have consistently met our expectations in terms of quality, finish, and reliability. The products have been well accepted by our customers, leading to repeat business and increased confidence in the brand. Their prompt deliveries and professional support have made them a valued supplier for our organization.",
  },
  {
    title: "K. Nirupama, Admin, Hi-Tech Refrigeration Private Limited, Karnataka",
    text: "As a distributor, we are extremely happy to be associated with Parasmani. Their timely communication, consistent product quality and customer-focused approach have helped us serve our customers more effectively. Parasmani's PTP K-Series for VRF applications has been well accepted in the market and continues to receive positive feedback for its quality and dependable performance.",
  },
];

const READ = 9000; // ms on each one: the longest takes most of that to read

const Apollo = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [held, setHeld] = useState(false); // under the mouse, or just touched

  const go = (step) =>
    setActiveIndex((current) => (current + step + testimonials.length) % testimonials.length);

  useEffect(() => {
    if (held) return undefined;
    const next = setTimeout(() => go(1), READ);
    return () => clearTimeout(next);
  }, [activeIndex, held]);

  // Swipe left or right on a phone.
  const touch = useRef(null);
  const onTouchEnd = (e) => {
    const moved = e.changedTouches[0].clientX - (touch.current?.x ?? 0);
    const down = e.changedTouches[0].clientY - (touch.current?.y ?? 0);
    if (touch.current && Math.abs(moved) > 45 && Math.abs(moved) > Math.abs(down) * 1.5) go(moved < 0 ? 1 : -1);
    touch.current = null;
  };

  return (
    <section className="bg-white px-4 py-[80px] sm:px-6 md:py-[120px]">
      {/* Section Heading */}
      <div className="mx-auto mb-16 text-center">
        <p className="mb-3 eyebrow-2 tracking-[0.3em] text-[#C43A26]">
          TESTIMONIALS
        </p>

        <h2 className="h2 tracking-tight text-[#272727]">
          What Our Clients Say
        </h2>
      </div>

      <div
        className="relative mx-auto flex max-w-[1269px] items-center justify-center"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
        onTouchStart={(e) => {
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={onTouchEnd}
      >
        {/* Left Arrow */}
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous testimonial"
          className="absolute -left-3 z-20 flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#D7DDE8] bg-white text-[#14204A] shadow-[0_10px_28px_rgba(20,28,58,0.08)] transition-all hover:bg-[#F8F9FA] md:left-0 md:h-[54px] md:w-[54px]"
        >
          <ChevronLeft size={22} strokeWidth={1.8} />
        </button>

        {/* Card Stack */}
        <div className="relative w-full max-w-[980px] px-10 md:px-16 xl:px-0">
          {/* Back Cards */}
          <div className="absolute left-[-54px] top-[34px] hidden h-[350px] w-full rounded-[24px] bg-white shadow-[0_14px_35px_rgba(20,28,58,0.08)] xl:block" />
          <div className="absolute left-[-28px] top-[18px] hidden h-[382px] w-full rounded-[24px] bg-white shadow-[0_14px_35px_rgba(20,28,58,0.08)] xl:block" />

          <div className="absolute right-[-54px] top-[34px] hidden h-[350px] w-full rounded-[24px] bg-white shadow-[0_14px_35px_rgba(20,28,58,0.08)] xl:block" />
          <div className="absolute right-[-28px] top-[18px] hidden h-[382px] w-full rounded-[24px] bg-white shadow-[0_14px_35px_rgba(20,28,58,0.08)] xl:block" />

          {/* Main Card */}
          <div className="relative z-10 flex min-h-[360px] flex-col items-center justify-center rounded-[22px] border border-[#E6A15A] bg-white px-5 py-[44px] shadow-[0_18px_45px_rgba(20,28,58,0.1)] sm:min-h-[390px] sm:px-8 md:min-h-[430px] md:rounded-[24px] md:py-[80px]">
            {/* All of them share one grid cell, so the card is always as tall as
                the longest and the page below never jumps as they change. */}
            <div className="grid">
              {testimonials.map((item, index) => (
                <div
                  key={item.title}
                  aria-hidden={activeIndex !== index}
                  className={`col-start-1 row-start-1 self-center text-center transition-opacity duration-500 ${
                    activeIndex === index ? "" : "pointer-events-none opacity-0"
                  }`}
                >
                  <h3 className="h3 mb-[20px] leading-[1.2] tracking-normal text-[#454545] md:mb-[24px]">
                    {item.title}
                  </h3>
                  <p className="p3 mx-auto max-w-[760px] text-center font-albert font-normal leading-[1.5] tracking-normal text-[#454545]">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Arrow */}
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next testimonial"
          className="absolute -right-3 z-20 flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#D7DDE8] bg-white text-[#14204A] shadow-[0_10px_28px_rgba(20,28,58,0.08)] transition-all hover:bg-[#F8F9FA] md:right-0 md:h-[54px] md:w-[54px] "
        >
          <ChevronRight size={22} strokeWidth={1.8} />
        </button>
      </div>

      {/* Dots */}
      <div className="mt-8 flex justify-center gap-2">
        {testimonials.map((_, index) => (
          <button
            key={index}
            onClick={() => setActiveIndex(index)}
            aria-label={`Show testimonial ${index + 1} of ${testimonials.length}`}
            aria-current={activeIndex === index ? "true" : undefined}
            className={`relative h-[6px] w-[6px] rounded-full transition-all after:absolute after:-inset-x-[4px] after:-inset-y-[12px] ${
              activeIndex === index ? "bg-[#14204A] w-[22px]" : "bg-[#D7DDE8]"
            }`}
          />
        ))}
      </div>
    </section>
  );
};

export default Apollo;
