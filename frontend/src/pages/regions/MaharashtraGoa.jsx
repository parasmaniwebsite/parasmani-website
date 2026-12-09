import { Link } from "react-router-dom";
import WhatWeSupplySection from "../../components/WhatWeSupplySection";
import { FAQ_DATA } from "./maharashtraGoa/faqData";
import { REGIONS } from "./maharashtraGoa/regionData";
// Unsplash photo by Previn Samuel (Unsplash License: free commercial use, no
// attribution required). https://unsplash.com/photos/vr6nMSlyTJs
import mumbaiHero from "../../assets/regions/mumbai-sea-link.webp";

/*
 * Regional landing page: copper tubes in Maharashtra & Goa.
 *
 * Every fact on this page came from the owner (Dec 2026). Madhukar Impex is
 * the dealer for Maharashtra & Goa: name and address shown, but no phone or
 * email, because enquiries come to Parasmani first and are passed on. Do not call
 * them "authorised", "exclusive" or "official": there is no agreement saying
 * so. Their range lists only what they stock besides copper; other copper
 * tube brands they carry are deliberately left out.
 *
 * PROJECTS renders a section only once it has entries. Fill it from the
 * owner's list (project names only, never client or dealer names).
 */

const WHATSAPP_URL =
  "https://wa.me/919819134044?text=" +
  encodeURIComponent("Hi Parasmani, I need copper tubes in Maharashtra / Goa.");

const BUY_ROUTES = [
  {
    eyebrow: "Ready stock",
    title: "Through our dealer, Madhukar Impex",
    points: [
      "Dealer for Maharashtra and Goa",
      "Ready stock of Parasmani tubes, coils and fittings",
      "Best for contractors, smaller and urgent orders",
      "Enquire with us and we connect you",
    ],
    address: [
      "Madhukar Impex",
      "26, Blue Rose Industrial Estate, Western Express Highway",
      "Borivali East, Mumbai, Maharashtra 400066",
    ],
  },
  {
    eyebrow: "Direct from factory",
    title: "From our Umbergaon plant",
    points: [
      "Dispatch in 7 to 10 days",
      "Minimum order 300 kg",
      "Best for projects, OEMs and bulk orders",
      "Medical gas tubes to EN 13348 with batch test certificates",
    ],
  },
];

const AT_A_GLANCE = [
  ["Manufacturer", "Parasmani Tubes Copper Pvt. Ltd., Umbergaon, Gujarat"],
  ["Products", "Seamless straight copper tubes, pancake coils and copper fittings"],
  ["Ready stock", "Madhukar Impex, Borivali East, Mumbai"],
  ["Direct from factory", "Dispatch in 7 to 10 days, minimum order 300 kg"],
  ["Medical gas", "Tubes to EN 13348 with batch test certificates"],
  ["Coverage", "All of Maharashtra and Goa"],
];

const DEALER_RANGE = [
  { name: "K-Flex insulation", detail: "Tubes, sheets, clad and K-Fonik acoustic" },
  { name: "Insulation adhesive and tape", detail: "For sealing joints and seams" },
  { name: "Brazing rods", detail: "For copper-to-copper joints" },
  { name: "RR Kabel cables", detail: "Flexible and shielded" },
  { name: "Prince PVC drain pipe", detail: "Pipes, fittings and solvent" },
];

// { name, city, product, year } — project names only. Empty hides the section.
const PROJECTS = [];

const MaharashtraGoa = () => (
  <div className="w-full bg-white font-albert text-[#272727] antialiased overflow-x-clip">
    {/* 1. Hero */}
    {/* Same pattern as the Downloads header: text on white at left, photo on
        the right fading into white (from below on mobile). */}
    <section className="relative flex w-full flex-col-reverse overflow-hidden bg-white md:min-h-[520px] md:flex-row md:items-center">
      <div className="relative z-20 mx-auto w-full max-w-[1360px] px-6 py-10 sm:px-12 md:px-16 md:py-20 lg:px-20">
        <div className="max-w-[560px]">
          <span className="eyebrow-2 mb-4 block uppercase tracking-[0.3em] text-[#9E5A30]">
            Maharashtra &amp; Goa
          </span>
          <h1 className="h1 leading-[1.15] text-[#18234D]">
            Copper Tubes, Coils and Fittings in Maharashtra and Goa
          </h1>
          <p className="p1 mt-6 font-light leading-[1.6] text-[#19234D]/85">
            Parasmani makes seamless copper tubes in Umbergaon, on the
            Gujarat–Maharashtra border. Buy from ready stock through our dealer
            Madhukar Impex, or order direct from the factory with dispatch in 7
            to 10 days.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Link
              to="/contact"
              className="b2 inline-flex h-[52px] items-center justify-center rounded-full bg-[#18234D] px-8 font-medium text-white transition-colors hover:bg-[#253468]"
            >
              Enquire Now
            </Link>
            <a
              href={WHATSAPP_URL}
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
          src={mumbaiHero}
          alt="Bandra–Worli Sea Link and the Mumbai skyline"
          width="1920"
          height="1129"
          fetchPriority="high"
          className="h-full w-full select-none object-cover object-center"
        />
      </div>
    </section>

    {/* At a glance: the page's key facts as short, self-contained lines, so
        AI answer engines (Google AI Overviews, ChatGPT, Perplexity) can quote
        them directly. Keep every line true and in step with the sections below. */}
    <section aria-labelledby="mh-glance" className="w-full px-6 pt-4 md:pt-8">
      <div className="mx-auto max-w-[1100px] rounded-2xl border border-gray-100 bg-[#FAFAFA] p-6 md:p-8">
        <h2 id="mh-glance" className="eyebrow-2 uppercase tracking-[0.2em] text-[#9E5A30]">
          At a glance
        </h2>
        <dl className="mt-5 grid gap-x-10 gap-y-4 text-[15px] leading-[1.5] sm:grid-cols-2">
          {AT_A_GLANCE.map(([term, detail]) => (
            <div key={term}>
              <dt className="font-medium text-[#18234D]">{term}</dt>
              <dd className="text-[#474747]">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>

    {/* 2. Two ways to buy */}
    <section className="w-full px-6 py-16 md:py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="h2 text-center text-[#18234D]">Two ways to buy</h2>
        <p className="p2 mx-auto mt-4 max-w-[640px] text-center text-[#474747]">
          Every enquiry comes to us first. We supply from dealer stock or
          direct from the factory, whichever suits your quantity and timeline.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {BUY_ROUTES.map((route) => (
            <div
              key={route.eyebrow}
              className="rounded-2xl border border-gray-100 bg-[#FAFAFA] p-8"
            >
              <span className="eyebrow-2 block uppercase tracking-[0.2em] text-[#9E5A30]">
                {route.eyebrow}
              </span>
              <h3 className="mt-3 text-[20px] font-medium text-[#18234D]">
                {route.title}
              </h3>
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
    <WhatWeSupplySection
      eyebrow="Parasmani copper"
      title="Made in Umbergaon. Supplied across the state."
    />

    {/* 4. Dealer range */}
    <section className="w-full bg-[#FAFAFA] px-6 py-16 md:py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="h2 text-center text-[#18234D]">
          Complete HVAC material from one dealer
        </h2>
        <p className="p2 mx-auto mt-4 max-w-[680px] text-center text-[#474747]">
          Alongside Parasmani copper, Madhukar Impex stocks the materials an
          HVAC site needs, so tubes, insulation and accessories arrive together.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DEALER_RANGE.map((item) => (
            <div key={item.name} className="rounded-2xl border border-gray-100 bg-white p-6">
              <h3 className="text-[17px] font-medium text-[#18234D]">{item.name}</h3>
              <p className="mt-2 text-[14px] text-[#474747]">{item.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-[13px] text-[#474747]">
          K-Flex, RR Kabel and Prince are trademarks of their respective owners.
          Madhukar Impex is an independent dealer.
        </p>
      </div>
    </section>

    {/* 5. Cities */}
    <section className="w-full px-6 py-16 md:py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="h2 text-center text-[#18234D]">Where we supply</h2>
        <p className="p2 mx-auto mt-4 max-w-[640px] text-center text-[#474747]">
          Copper tubes, coils and fittings for HVAC, refrigeration, medical gas
          and plumbing projects across Maharashtra and Goa.
        </p>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {REGIONS.map((region) => (
            <div key={region.name}>
              <h3 className="text-[16px] font-medium text-[#18234D]">{region.name}</h3>
              <p className="mt-2 text-[15px] leading-[1.7] text-[#474747]">
                {region.cities.join(" · ")}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* 6. Projects (renders once the owner's list is added) */}
    {PROJECTS.length > 0 && (
      <section className="w-full bg-[#FAFAFA] px-6 py-16 md:py-24">
        <div className="mx-auto max-w-[1100px]">
          <h2 className="h2 text-center text-[#18234D]">
            Projects supplied in Maharashtra and Goa
          </h2>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2">
            {PROJECTS.map((p) => (
              <li key={p.name} className="rounded-2xl border border-gray-100 bg-white p-6">
                <span className="text-[17px] font-medium text-[#18234D]">{p.name}</span>
                <span className="mt-1 block text-[14px] text-[#474747]">
                  {[p.city, p.product, p.year].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    )}

    {/* 7. FAQ */}
    <section className="w-full px-6 py-16 md:py-24">
      <div className="mx-auto max-w-[860px]">
        <h2 className="h2 text-center text-[#18234D]">Frequently asked questions</h2>
        <div className="mt-10 divide-y divide-gray-200 border-y border-gray-200">
          {FAQ_DATA.map((faq) => (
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

    {/* 8. Closing CTA */}
    <section className="w-full bg-[#17234F] px-6 py-16 md:py-20">
      <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-8 text-center md:flex-row md:justify-between md:text-left">
        <div>
          <h2 className="h2 text-white">Need copper tubes in Maharashtra or Goa?</h2>
          <p className="p2 mt-3 text-white/90">
            Send your sizes and quantity. We will quote from stock or from the factory.
          </p>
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

export default MaharashtraGoa;
