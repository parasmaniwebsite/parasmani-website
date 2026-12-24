import { useState } from "react";
import { Link } from "react-router-dom";
import WhatWeSupplySection from "../../components/WhatWeSupplySection";
import { REGION_BY_PATH, REGION_PAGES } from "./regionPages";

/*
 * One template for every regional landing page. All text, cities and FAQs
 * live in regionPages.js; this file only lays them out. Read the facts rules
 * at the top of regionPages.js before changing any copy.
 *
 * Hero photos are all from Unsplash under the Unsplash License (free
 * commercial use, no attribution required):
 *   mumbai-sea-link            Previn Samuel   unsplash.com/photos/vr6nMSlyTJs
 *   ahmedabad-atal-bridge                      unsplash.com/photos/px_lNdmB8uo
 *   delhi-india-gate                           unsplash.com/photos/XjKaPInYVCM
 *   kolkata-howrah-bridge                      unsplash.com/photos/fOk9xfMLd4k
 *   bengaluru-vidhana-soudha                   unsplash.com/photos/wKbkirQg6TE
 *   export-container-port      Ali Mkumbwa     unsplash.com/photos/Annl9CjEaEs
 *   northeast-tea-garden       Debarghya Meikap unsplash.com/photos/ukfdtbM_5Cg
 *                              (tea garden, Namsai, Arunachal Pradesh)
 */
import mumbai from "../../assets/regions/mumbai-sea-link.webp";
import mumbai800 from "../../assets/regions/mumbai-sea-link-800.webp";
import ahmedabad from "../../assets/regions/ahmedabad-atal-bridge.webp";
import ahmedabad800 from "../../assets/regions/ahmedabad-atal-bridge-800.webp";
import delhi from "../../assets/regions/delhi-india-gate.webp";
import delhi800 from "../../assets/regions/delhi-india-gate-800.webp";
import kolkata from "../../assets/regions/kolkata-howrah-bridge.webp";
import kolkata800 from "../../assets/regions/kolkata-howrah-bridge-800.webp";
import bengaluru from "../../assets/regions/bengaluru-vidhana-soudha.webp";
import bengaluru800 from "../../assets/regions/bengaluru-vidhana-soudha-800.webp";
import getStartedImg from "../../assets/products/sct/getStartedImg.webp";
import exportPort from "../../assets/regions/export-container-port.webp";
import exportPort800 from "../../assets/regions/export-container-port-800.webp";
import northeastTea from "../../assets/regions/northeast-tea-garden.webp";
import northeastTea800 from "../../assets/regions/northeast-tea-garden-800.webp";

const HERO = {
  maharashtra: { src: mumbai, small: mumbai800, alt: "Bandra–Worli Sea Link and the Mumbai skyline", width: 1920, height: 1129 },
  gujarat: { src: ahmedabad, small: ahmedabad800, alt: "Atal Bridge over the Sabarmati riverfront in Ahmedabad", width: 1920, height: 1440 },
  north: { src: delhi, small: delhi800, alt: "India Gate in New Delhi at dusk", width: 1920, height: 1280 },
  east: { src: kolkata, small: kolkata800, alt: "Howrah Bridge over the Hooghly river in Kolkata", width: 1920, height: 1280 },
  south: { src: bengaluru, small: bengaluru800, alt: "Vidhana Soudha in Bengaluru", width: 1920, height: 1280 },
  northeast: { src: northeastTea, small: northeastTea800, alt: "Tea garden in Namsai, Arunachal Pradesh", width: 1600, height: 1067 },
  export: { src: exportPort, small: exportPort800, alt: "Container port with cranes and stacked shipping containers", width: 1920, height: 1279 },
};

/* The pan-India note under the city cards. A page can pass its own (Export
   does, since it lists countries rather than Indian cities). */
const DEFAULT_BANNER = {
  title: "Pan-India supply",
  text: "These are only the main cities. We deliver to every district, town and project site across India. If your location is not listed, we still supply there.",
  button: "Send your site location",
};

// Section header in the site's standard style (same classes as the product
// and industry pages): red eyebrow, dark h2, left aligned.
const SectionHead = ({ id, eyebrow, title, intro }) => (
  <div className="mb-12 md:mb-14">
    <span className="eyebrow-2 mb-1 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">{eyebrow}</span>
    <h2 id={id} className="h2 mb-4 leading-tight tracking-tight text-[#272727]">{title}</h2>
    {intro && <p className="p2 max-w-3xl font-albert font-extralight text-[#454545]/80">{intro}</p>}
  </div>
);

const RegionPage = ({ path }) => {
  const region = REGION_BY_PATH[path];
  const banner = region.banner ?? DEFAULT_BANNER;
  const [openFaq, setOpenFaq] = useState(0);
  const hero = HERO[region.image];
  const glanceId = `${region.image}-glance`;
  const citiesId = `${region.image}-cities`;

  return (
    <div className="w-full bg-white font-albert text-[#272727] antialiased overflow-x-clip">
      {/* 1. Hero: same pattern as the Downloads header. Text on white at
          left, photo on the right fading into white (from below on mobile). */}
      <header className="relative flex min-h-[300px] w-full select-none flex-col-reverse items-stretch overflow-hidden border-b border-gray-100 bg-white md:min-h-[260px] md:flex-row md:items-center md:border-b-0 lg:min-h-[280px]">
        <div className="relative z-20 mx-auto flex w-full max-w-[1360px] items-center px-5 py-8 sm:px-12 md:px-16 md:py-10 lg:px-20">
          <div className="w-full max-w-[550px] text-center md:text-left">
            <h1 className="h1 mb-3 tracking-tight text-[#18234D]">{region.h1}</h1>
            <p className="p1 mx-auto max-w-[480px] font-light leading-relaxed text-[#19234D]/85 md:mx-0">{region.intro}</p>
          </div>
        </div>

        <div className="pointer-events-none relative z-0 h-[180px] w-full shrink-0 self-stretch md:absolute md:inset-y-0 md:right-0 md:h-full md:w-2/3 lg:w-3/5">
          <div className="absolute inset-y-0 left-0 z-10 hidden w-full bg-gradient-to-r from-white via-white/80 to-transparent md:block md:w-1/3" />
          <div className="absolute inset-0 z-10 block bg-gradient-to-t from-white via-transparent to-transparent md:hidden" />
          <img
            src={hero.src}
            srcSet={`${hero.small} 800w, ${hero.src} ${hero.width}w`}
            sizes="(min-width: 768px) 67vw, 100vw"
            alt={hero.alt}
            width={hero.width}
            height={hero.height}
            fetchPriority="high"
            className="h-full w-full select-none object-cover object-center"
          />
        </div>
      </header>

      {/* At a glance: the page's key facts as short, self-contained lines, so
          AI answer engines (Google AI Overviews, ChatGPT, Perplexity) can
          quote them directly. */}
      <section aria-labelledby={glanceId} className="w-full pt-4 md:pt-8">
        <div className="mx-auto max-w-[1140px] px-6 md:px-12">
          <div className="rounded-2xl border border-gray-100 bg-[#FAFAFA] p-6 md:p-8">
            <h2 id={glanceId} className="eyebrow-2 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">
              At a glance
            </h2>
            <dl className="mt-5 grid gap-x-10 gap-y-4 font-albert text-[14px] leading-[1.6] sm:grid-cols-2">
              {region.glance.map(([term, detail]) => (
                <div key={term}>
                  <dt className="font-medium text-[#272727]">{term}</dt>
                  <dd className="font-light text-[#454545]">{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Cities: one card per state or area, right under the facts so the
          places a visitor searched for are the first thing they see. Sites
          the owner has supplied show inside the card for that area. */}
      <section aria-labelledby={citiesId} className="w-full pt-16 md:pt-24">
        <div className="mx-auto max-w-[1140px] px-6 md:px-12">
          <SectionHead
            id={citiesId}
            eyebrow={region.placesEyebrow ?? "Where we supply"}
            title={region.placesTitle ?? `Cities we supply in ${region.menuLabel}`}
            intro={region.citiesIntro}
          />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {region.cityGroups.map((group) => {
              const sites = region.projects.filter((p) => p.group === group.name);
              return (
                <li
                  key={group.name}
                  className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-[0_2px_12px_rgba(24,35,77,0.06)] transition-shadow hover:shadow-[0_6px_24px_rgba(24,35,77,0.10)]"
                >
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-[2px] flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F8F1E8] text-[#C68344]">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </svg>
                    </span>
                    <div>
                      <h3 className="font-albert text-[20px] font-medium leading-[1.3] text-[#272727]">{group.name}</h3>
                      <span className="text-[13px] font-albert text-[#454545]">
                        {group.cities.length}{" "}
                        {region.placeType === "Country"
                          ? group.cities.length === 1 ? "country" : "countries"
                          : group.cities.length === 1 ? "city" : "cities"}
                      </span>
                    </div>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {group.cities.map((city) => (
                      <li
                        key={city}
                        className="rounded-full border border-[#EAEAEA] bg-[#FAFAFA] px-3 py-[5px] font-albert text-[14px] leading-[1.3] text-[#272727]"
                      >
                        {city}
                      </li>
                    ))}
                  </ul>
                  {group.note && (
                    <div className="mt-auto pt-5">
                      <div className="border-t border-gray-100 pt-4">
                        <span className="eyebrow-2 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">{region.noteLabel}</span>
                        <p className="mt-2 font-albert text-[14px] leading-[1.6] text-[#454545]">{group.note}</p>
                      </div>
                    </div>
                  )}
                  {sites.length > 0 && (
                    <div className="mt-auto pt-5">
                      <div className="border-t border-gray-100 pt-4">
                        <span className="eyebrow-2 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">Sites supplied</span>
                        <ul className="mt-2 space-y-1 font-albert text-[14px] leading-[1.6] text-[#454545]">
                          {sites.map((p) => (
                            <li key={p.name}>
                              <span className="font-medium text-[#272727]">{p.name}</span>, {p.city}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {/* The lists above are the main towns only; this says so plainly. */}
          <div className="mt-8 flex flex-col items-start gap-5 rounded-2xl bg-[#18234D] p-6 text-white md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex items-start gap-4">
              <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#E0A46B]">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
                </svg>
              </span>
              <div>
                <h3 className="font-albert text-[20px] font-medium">{banner.title}</h3>
                <p className="mt-1 font-albert text-[14px] font-light leading-[1.6] text-white/85">
                  {banner.text}
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="b2 inline-flex h-[48px] shrink-0 items-center justify-center rounded-full bg-white px-7 font-medium text-[#18234D] transition-colors hover:bg-[#F8F1E8]"
            >
              {banner.button}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. How to buy */}
      <section className="w-full py-16 md:py-24">
        <div className="mx-auto max-w-[1140px] px-6 md:px-12">
          <SectionHead eyebrow="How to buy" title={region.buyTitle} intro={region.buyIntro} />
          <div className="grid gap-6 md:grid-cols-2">
            {region.routes.map((route) => (
              <div key={route.eyebrow} className="rounded-2xl border border-gray-100 bg-[#FAFAFA] p-8">
                <span className="eyebrow-2 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">
                  {route.eyebrow}
                </span>
                <h3 className="mt-3 font-albert text-[20px] font-medium text-[#272727]">{route.title}</h3>
                <ul className="mt-5 space-y-3">
                  {route.points.map((point) => (
                    <li key={point} className="flex gap-3 font-albert text-[14px] font-light leading-[1.6] text-[#454545]">
                      <span aria-hidden="true" className="mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#C68344]" />
                      {point}
                    </li>
                  ))}
                </ul>
                {route.address && (
                  <address className="mt-6 border-t border-gray-200 pt-5 font-albert text-[14px] not-italic leading-[1.6] text-[#454545]">
                    <span className="block font-medium text-[#272727]">{route.address[0]}</span>
                    {route.address.slice(1).map((line) => (
                      <span key={line} className="block">{line}</span>
                    ))}
                  </address>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Parasmani products */}
      <WhatWeSupplySection eyebrow="Parasmani copper" title={region.productsTitle} />

      {/* 4. Dealer range (only where a dealer is named) */}
      {region.dealerRange && (
        <section className="w-full bg-[#FAFAFA] py-16 md:py-24">
          <div className="mx-auto max-w-[1140px] px-6 md:px-12">
            <SectionHead eyebrow="From our dealer" title={region.dealerRange.title} intro={region.dealerRange.intro} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {region.dealerRange.items.map((item) => (
                <div key={item.name} className="rounded-2xl border border-gray-100 bg-white p-6">
                  <h3 className="font-albert text-[20px] font-medium text-[#272727]">{item.name}</h3>
                  <p className="mt-2 font-albert text-[14px] font-light leading-[1.6] text-[#454545]">{item.detail}</p>
                </div>
              ))}
            </div>
            <p className="mt-8 font-albert text-[13px] font-light text-[#454545]">{region.dealerRange.note}</p>
          </div>
        </section>
      )}

      {/* 7. FAQ: same markup and classes as the FAQ on the product pages
          (StraightCopperTube.jsx). Answers stay in the HTML when closed, so
          Google and the FAQPage markup still see them. */}
      <section className="relative bg-white py-16 md:py-24">
        <div className="mx-auto max-w-[1140px] px-6 text-left md:px-12">
          <div className="mb-14">
            <span className="eyebrow-2 mb-1 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">
              FREQUENTLY ASKED QUESTIONS (FAQ)
            </span>
            <h2 className="h2 mb-4 leading-tight tracking-tight text-[#272727]">Questions We Hear Often</h2>
          </div>
          <div className="flex w-full flex-col">
            {region.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.id}
                  className={`w-full transition-all duration-300 ${isOpen ? "border-b border-[#CD8B4E]" : "border-b border-gray-200"}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="group flex w-full items-center justify-between gap-6 bg-transparent py-6 text-left"
                  >
                    <span className="font-albert text-[16px] font-normal leading-snug tracking-wide text-[#272727]">
                      {faq.question}
                    </span>
                    <div
                      className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
                        isOpen ? "bg-[#EDD9C5]" : "bg-[#F4F4F4] group-hover:bg-[#EAEAEA]"
                      }`}
                    >
                      {isOpen ? (
                        <svg className="h-6.5 w-6.5 text-[#231F20]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-6 text-[#231F20]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      )}
                    </div>
                  </button>
                  <div
                    className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "max-h-[300px] pb-8 opacity-100" : "max-h-0 opacity-0"}`}
                  >
                    <p className="max-w-[860px] font-albert text-[13px] leading-relaxed text-[#454545]">{faq.answer}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Links to the other zone pages: one click between regions for
          visitors, and internal links that tie the set together for Google. */}
      <nav aria-label="Other regions we supply" className="w-full pb-16 md:pb-24">
        <div className="mx-auto max-w-[1140px] px-6 md:px-12">
          <h2 className="eyebrow-2 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">We also supply</h2>
          <ul className="mt-5 flex flex-wrap gap-3">
            {REGION_PAGES.filter((r) => r.path !== path).map((r) => (
              <li key={r.path}>
                <Link
                  to={r.path}
                  className="b2 inline-flex h-[44px] items-center rounded-full border border-[#18234D]/25 px-6 text-[15px] text-[#18234D] transition-colors hover:border-[#18234D] hover:bg-[#F8F1E8]"
                >
                  {r.menuLabel}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* 8. GET STARTED: same layout and classes as the closing banner on
          the product pages (StraightCopperTube.jsx), with its photo. */}
      <section className="relative flex min-h-none items-center overflow-hidden bg-[#FBFBFB] pb-0 pt-10 lg:min-h-[480px] lg:pb-24 lg:pt-15">
        <div className="relative z-10 mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-12 px-4 md:px-2 lg:grid-cols-12">
          <div className="text-center lg:col-span-7 lg:pl-12 lg:text-left xl:pl-20">
            <span className="eyebrow-2 mb-1 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">
              GET STARTED
            </span>
            <h2 className="h2 mb-4 leading-tight tracking-tight text-[#272727]">{region.ctaTitle}</h2>
            <p className="p2 mx-auto mb-8 max-w-3xl font-albert font-extralight text-[#454545]/80 lg:mx-0 lg:mb-10">
              {region.ctaText}
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
              <Link
                to="/contact"
                className="b2 relative z-20 flex h-[54px] w-full items-center justify-center whitespace-nowrap rounded-full border border-[#162046] bg-white px-6 font-medium text-[#162046] transition-colors hover:bg-[#162046]/5 sm:w-[280px]"
              >
                Enquire Now
              </Link>
              <Link
                to="/"
                className="b2 flex h-[54px] w-full items-center justify-center whitespace-nowrap rounded-full bg-[#18234D] px-6 font-medium text-white shadow-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] sm:w-[280px]"
              >
                Explore Parasmani
              </Link>
            </div>
          </div>
          <div className="pointer-events-none -mx-6 mt-8 block w-screen translate-x-2 select-none overflow-hidden lg:hidden">
            <img
              src={getStartedImg}
              alt="Hands presenting a clean Parasmani straight copper tube"
              loading="lazy"
              className="h-auto min-h-[220px] w-full translate-y-2 object-cover object-center"
            />
          </div>
          <div className="pointer-events-none hidden h-full lg:col-span-5 lg:block" />
        </div>
        <div className="pointer-events-none absolute bottom-0 right-0 z-0 hidden h-full select-none items-end justify-end lg:flex lg:w-[45%]">
          <img
            src={getStartedImg}
            alt="Hands presenting a clean Parasmani straight copper tube"
            loading="lazy"
            className="h-full w-auto max-w-[640px] translate-y-2 object-contain object-bottom object-right xl:max-w-[720px]"
          />
        </div>
      </section>
    </div>
  );
};

export default RegionPage;
