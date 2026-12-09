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
 */
import mumbai from "../../assets/regions/mumbai-sea-link.webp";
import ahmedabad from "../../assets/regions/ahmedabad-atal-bridge.webp";
import delhi from "../../assets/regions/delhi-india-gate.webp";
import kolkata from "../../assets/regions/kolkata-howrah-bridge.webp";
import bengaluru from "../../assets/regions/bengaluru-vidhana-soudha.webp";

const HERO = {
  maharashtra: { src: mumbai, alt: "Bandra–Worli Sea Link and the Mumbai skyline", width: 1920, height: 1129 },
  gujarat: { src: ahmedabad, alt: "Atal Bridge over the Sabarmati riverfront in Ahmedabad", width: 1920, height: 1440 },
  north: { src: delhi, alt: "India Gate in New Delhi at dusk", width: 1920, height: 1280 },
  east: { src: kolkata, alt: "Howrah Bridge over the Hooghly river in Kolkata", width: 1920, height: 1280 },
  south: { src: bengaluru, alt: "Vidhana Soudha in Bengaluru", width: 1920, height: 1280 },
};

const RegionPage = ({ path }) => {
  const region = REGION_BY_PATH[path];
  const hero = HERO[region.image];
  const whatsappUrl = `https://wa.me/919819134044?text=${encodeURIComponent(region.whatsapp)}`;
  const glanceId = `${region.image}-glance`;
  const citiesId = `${region.image}-cities`;

  return (
    <div className="w-full bg-white font-albert text-[#272727] antialiased overflow-x-clip">
      {/* 1. Hero: same pattern as the Downloads header. Text on white at
          left, photo on the right fading into white (from below on mobile). */}
      <section className="relative flex w-full flex-col-reverse overflow-hidden bg-white md:min-h-[520px] md:flex-row md:items-center">
        <div className="relative z-20 mx-auto w-full max-w-[1360px] px-6 py-10 sm:px-12 md:px-16 md:py-20 lg:px-20">
          <div className="max-w-[560px]">
            <span className="eyebrow-2 mb-4 block uppercase tracking-[0.3em] text-[#9E5A30]">
              {region.eyebrow}
            </span>
            <h1 className="h1 leading-[1.15] text-[#18234D]">{region.h1}</h1>
            <p className="p1 mt-6 font-light leading-[1.6] text-[#19234D]/85">{region.intro}</p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                to="/contact"
                className="b2 inline-flex h-[52px] items-center justify-center rounded-full bg-[#18234D] px-8 font-medium text-white transition-colors hover:bg-[#253468]"
              >
                Enquire Now
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="b2 inline-flex h-[52px] items-center justify-center rounded-full border border-[#18234D] bg-white/70 px-8 font-medium text-[#18234D] transition-colors hover:bg-[#F8F1E8]"
              >
                WhatsApp Us
              </a>
            </div>
          </div>
        </div>

        <div className="pointer-events-none relative h-[220px] w-full shrink-0 sm:h-[280px] md:absolute md:inset-y-0 md:right-0 md:h-full md:w-2/3 lg:w-3/5">
          <div className="absolute inset-y-0 left-0 z-10 hidden w-1/2 bg-gradient-to-r from-white via-white/80 to-transparent md:block" />
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-white via-transparent to-transparent md:hidden" />
          <img
            src={hero.src}
            alt={hero.alt}
            width={hero.width}
            height={hero.height}
            fetchPriority="high"
            className="h-full w-full select-none object-cover object-center"
          />
        </div>
      </section>

      {/* At a glance: the page's key facts as short, self-contained lines, so
          AI answer engines (Google AI Overviews, ChatGPT, Perplexity) can
          quote them directly. */}
      <section aria-labelledby={glanceId} className="w-full px-6 pt-4 md:pt-8">
        <div className="mx-auto max-w-[1100px] rounded-2xl border border-gray-100 bg-[#FAFAFA] p-6 md:p-8">
          <h2 id={glanceId} className="eyebrow-2 uppercase tracking-[0.2em] text-[#9E5A30]">
            At a glance
          </h2>
          <dl className="mt-5 grid gap-x-10 gap-y-4 text-[15px] leading-[1.5] sm:grid-cols-2">
            {region.glance.map(([term, detail]) => (
              <div key={term}>
                <dt className="font-medium text-[#18234D]">{term}</dt>
                <dd className="text-[#474747]">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Cities: one card per state or area, right under the facts so the
          places a visitor searched for are the first thing they see. Sites
          the owner has supplied show inside the card for that area. */}
      <section aria-labelledby={citiesId} className="w-full px-6 pt-16 md:pt-24">
        <div className="mx-auto max-w-[1100px]">
          <span className="eyebrow-2 block text-center uppercase tracking-[0.3em] text-[#9E5A30]">
            Where we supply
          </span>
          <h2 id={citiesId} className="h2 mt-3 text-center text-[#18234D]">
            Cities we supply in {region.menuLabel}
          </h2>
          <p className="p2 mx-auto mt-4 max-w-[640px] text-center text-[#474747]">{region.citiesIntro}</p>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                      <h3 className="text-[18px] font-medium leading-[1.3] text-[#18234D]">{group.name}</h3>
                      <span className="text-[13px] text-[#474747]">
                        {group.cities.length} {group.cities.length === 1 ? "city" : "cities"}
                      </span>
                    </div>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {group.cities.map((city) => (
                      <li
                        key={city}
                        className="rounded-full border border-[#18234D]/10 bg-[#FAFAFA] px-3 py-[5px] text-[14px] leading-[1.3] text-[#18234D]"
                      >
                        {city}
                      </li>
                    ))}
                  </ul>
                  {sites.length > 0 && (
                    <div className="mt-auto pt-5">
                      <div className="border-t border-gray-100 pt-4">
                        <span className="eyebrow-2 block uppercase tracking-[0.2em] text-[#9E5A30]">Sites supplied</span>
                        <ul className="mt-2 space-y-1 text-[14px] leading-[1.5] text-[#474747]">
                          {sites.map((p) => (
                            <li key={p.name}>
                              <span className="font-medium text-[#18234D]">{p.name}</span>, {p.city}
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
                <h3 className="text-[19px] font-medium">Pan-India supply</h3>
                <p className="mt-1 text-[15px] leading-[1.6] text-white/85">
                  These are only the main cities. We deliver to every district, town and project site across India. If your location is not listed, we still supply there.
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="b2 inline-flex h-[48px] shrink-0 items-center justify-center rounded-full bg-white px-7 font-medium text-[#18234D] transition-colors hover:bg-[#F8F1E8]"
            >
              Send your site location
            </Link>
          </div>
        </div>
      </section>

      {/* 2. How to buy */}
      <section className="w-full px-6 py-16 md:py-24">
        <div className="mx-auto max-w-[1100px]">
          <h2 className="h2 text-center text-[#18234D]">{region.buyTitle}</h2>
          <p className="p2 mx-auto mt-4 max-w-[640px] text-center text-[#474747]">{region.buyIntro}</p>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {region.routes.map((route) => (
              <div key={route.eyebrow} className="rounded-2xl border border-gray-100 bg-[#FAFAFA] p-8">
                <span className="eyebrow-2 block uppercase tracking-[0.2em] text-[#9E5A30]">
                  {route.eyebrow}
                </span>
                <h3 className="mt-3 text-[20px] font-medium text-[#18234D]">{route.title}</h3>
                <ul className="mt-5 space-y-3">
                  {route.points.map((point) => (
                    <li key={point} className="flex gap-3 text-[15px] leading-[1.5] text-[#474747]">
                      <span aria-hidden="true" className="mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#C68344]" />
                      {point}
                    </li>
                  ))}
                </ul>
                {route.address && (
                  <address className="mt-6 border-t border-gray-200 pt-5 text-[14px] not-italic leading-[1.6] text-[#474747]">
                    <span className="block font-medium text-[#18234D]">{route.address[0]}</span>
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
        <section className="w-full bg-[#FAFAFA] px-6 py-16 md:py-24">
          <div className="mx-auto max-w-[1100px]">
            <h2 className="h2 text-center text-[#18234D]">{region.dealerRange.title}</h2>
            <p className="p2 mx-auto mt-4 max-w-[680px] text-center text-[#474747]">
              {region.dealerRange.intro}
            </p>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {region.dealerRange.items.map((item) => (
                <div key={item.name} className="rounded-2xl border border-gray-100 bg-white p-6">
                  <h3 className="text-[17px] font-medium text-[#18234D]">{item.name}</h3>
                  <p className="mt-2 text-[14px] text-[#474747]">{item.detail}</p>
                </div>
              ))}
            </div>
            <p className="mt-8 text-center text-[13px] text-[#474747]">{region.dealerRange.note}</p>
          </div>
        </section>
      )}

      {/* 7. FAQ */}
      <section className="w-full px-6 py-16 md:py-24">
        <div className="mx-auto max-w-[860px]">
          <h2 className="h2 text-center text-[#18234D]">Frequently asked questions</h2>
          <div className="mt-10 divide-y divide-gray-200 border-y border-gray-200">
            {region.faqs.map((faq) => (
              <details key={faq.id} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[17px] font-medium text-[#18234D] [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span aria-hidden="true" className="mt-1 text-[20px] leading-none text-[#C68344] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[15px] leading-[1.7] text-[#474747]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Links to the other zone pages: one click between regions for
          visitors, and internal links that tie the set together for Google. */}
      <nav aria-label="Other regions we supply" className="w-full px-6 pb-16 md:pb-24">
        <div className="mx-auto max-w-[1100px] text-center">
          <h2 className="eyebrow-2 uppercase tracking-[0.2em] text-[#9E5A30]">We also supply</h2>
          <ul className="mt-5 flex flex-wrap justify-center gap-3">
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

      {/* 8. Closing CTA */}
      <section className="w-full bg-[#17234F] px-6 py-16 md:py-20">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-8 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <h2 className="h2 text-white">{region.ctaTitle}</h2>
            <p className="p2 mt-3 text-white/90">{region.ctaText}</p>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-4 sm:w-auto sm:flex-row">
            <Link
              to="/contact"
              className="b2 inline-flex h-[52px] items-center justify-center rounded-full bg-white px-10 font-medium text-[#17234F] transition-colors hover:bg-[#F8F1E8]"
            >
              Enquire Now
            </Link>
            <Link
              to="/"
              className="b2 inline-flex h-[52px] items-center justify-center rounded-full border border-white/60 px-10 font-medium text-white transition-colors hover:bg-white/10"
            >
              Explore Parasmani
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default RegionPage;
