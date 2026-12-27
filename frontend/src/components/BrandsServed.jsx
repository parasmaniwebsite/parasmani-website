import { useEffect, useRef, useState } from "react";
import metroLogo from "../assets/brands/metro.webp";
import appleLogo from "../assets/brands/apple.png";
import phonepeLogo from "../assets/brands/phonepe.png";
import narayanaLogo from "../assets/brands/narayana.webp";
import adaniLogo from "../assets/brands/adani.webp";
import metroCashLogo from "../assets/brands/metroCash.webp";
import rahejaLogo from "../assets/brands/raheja.webp";
import dellLogo from "../assets/brands/dell.webp";

import starbucks from "../assets/brands/starbucks.webp"
import deloitte from "../assets/brands/deloitte.webp"
import decathelon from "../assets/brands/decathelon.webp"
import worldtradercenter from "../assets/brands/worldtradercenter.webp"
import prestige from "../assets/brands/prestige.webp"
import wipro from "../assets/brands/wipro.webp"
import qualcom from "../assets/brands/qualcom.webp"
import amazon from "../assets/brands/amazon.webp"
import ongc from "../assets/brands/ongc.webp"
import hindustan from "../assets/brands/hindustan.webp"
import ibm from "../assets/brands/ibm.webp"
import indianrailways from "../assets/brands/indianrailways.webp"
import hydrabad from "../assets/brands/hydrabad.webp"
import mahindra from "../assets/brands/mahindra.webp"
import infosys from "../assets/brands/infosys.webp"
import mercedes from "../assets/brands/mercedes.webp"
import hp from "../assets/brands/hp.webp"
import ccd from "../assets/brands/ccd.webp"
import mcd from "../assets/brands/mcd.webp"
import gsk from "../assets/brands/gsk.webp"
import flipkart from "../assets/brands/flipkart.webp"
import cocacola from "../assets/brands/cocacola.webp"
import drReddy from "../assets/brands/dr-reddy.webp"
import itc from "../assets/brands/itc.webp"
import lt from "../assets/brands/lt.webp"
import himalaya from "../assets/brands/himalaya.webp"

const BrandsServed = () => {
  // "lazy" alone fetches a logo only as it slides in, which left gaps in the
  // strip. All of them are fetched once the section is about a screen away.
  const section = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "900px 0px" },
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  // name is what each logo reads, and becomes its alt text.
  const logos = [
    { src: metroLogo, name: "Namma Metro" },
    { src: appleLogo, name: "Apple" },
    { src: phonepeLogo, name: "PhonePe" },
    { src: narayanaLogo, name: "Narayana Hrudayalaya Hospitals" },
    { src: adaniLogo, name: "Adani" },
    { src: metroCashLogo, name: "METRO Cash & Carry" },
    { src: rahejaLogo, name: "K Raheja Corp" },
    { src: dellLogo, name: "Dell" },
    { src: starbucks, name: "Starbucks Coffee" },
    { src: deloitte, name: "Deloitte" },
    { src: decathelon, name: "Decathlon" },
    { src: worldtradercenter, name: "World Trade Center Bengaluru" },
    { src: prestige, name: "Prestige Group" },
    { src: wipro, name: "Wipro" },
    { src: qualcom, name: "Qualcomm" },
    { src: amazon, name: "Amazon" },
    { src: ongc, name: "ONGC" },
    { src: hindustan, name: "Hindustan Unilever Limited" },
    { src: ibm, name: "IBM" },
    { src: indianrailways, name: "Indian Railways" },
    { src: hydrabad, name: "Hyderabad Metro Rail" },
    { src: mahindra, name: "Mahindra" },
    { src: infosys, name: "Infosys" },
    { src: mercedes, name: "Mercedes-Benz" },
    { src: hp, name: "HP" },
    { src: ccd, name: "Café Coffee Day" },
    { src: mcd, name: "McDonald's" },
    { src: gsk, name: "GSK" },
    { src: flipkart, name: "Flipkart" },
    { src: cocacola, name: "Coca-Cola" },
    { src: drReddy, name: "Dr. Reddy's" },
    { src: itc, name: "ITC Limited" },
    { src: lt, name: "Larsen & Toubro" },
    { src: himalaya, name: "Himalaya" },
  ];

  // Two equal halves: the strip slides by exactly one of them, then repeats
  // without a jump. One half is about 8,000px, wider than any screen.
  const scrollLogos = [...logos, ...logos];

  return (
    <section ref={section} className="bg-[#F7F7F7] mt-20 py-[40px] overflow-hidden">
      <div className="max-w-[1269px] mx-auto text-center mb-[60px]">
        <h2 className="h2 text-[#272727] tracking-tight">
          Brands We’ve Served
        </h2>
      </div>

      {/* Added 'pause-on-hover' class here.
         Adding 'will-change-transform' tells the browser to use the GPU.
      */}
      <div className="relative w-full pause-on-hover group">
        {/* Gradients */}
        <div className="absolute left-0 top-0 w-10 md:w-[200px] h-full bg-linear-to-r from-[#F7F7F7] via-[#F7F7F7]/80 to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 w-10 md:w-[200px] h-full bg-linear-to-l from-[#F7F7F7] via-[#F7F7F7]/80 to-transparent z-10 pointer-events-none" />

        {/* The space between logos is part of each one, so both halves are equal */}
        <div className="flex w-fit animate-infinite-scroll [animation-duration:90s] items-center will-change-transform">
          {scrollLogos.map((logo, index) => (
            <div
              key={index}
              className="w-[180px] md:w-[240px] px-4 md:px-[30px] shrink-0 flex items-center justify-center"
            >
              <img
                src={logo.src}
                alt={logo.name}
                loading={near ? "eager" : "lazy"}
                className="max-w-full max-h-[65px] object-contain select-none"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-[1000px] mx-auto text-center mt-[80px] px-6">
        <p className="font-albert text-[14px] text-[#646C88] leading-relaxed opacity-85 ">
          Disclaimer: Products supplied directly or indirectly through our
          company, vendors, or channel partners. Logos belong to their
          respective owners.
        </p>
      </div>
    </section>
  );
};

export default BrandsServed;