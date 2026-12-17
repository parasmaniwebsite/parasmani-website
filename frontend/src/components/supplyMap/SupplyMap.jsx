import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoArrowRight } from "react-icons/go";
import { MAP_WIDTH, MAP_HEIGHT, FACTORY_POINT, STATES } from "./indiaStates";

/* Supply zones, in the same order and with the same labels as the "Where we
   supply" list in Navbar.jsx. Each links to its region page
   (pages/regions/regionPages.js). Export has no shape on the map. */
const ZONES = [
  { id: "mh", label: "Maharashtra & Goa", href: "/copper-tubes-maharashtra-goa" },
  { id: "gj", label: "Gujarat, Rajasthan & MP", href: "/copper-tubes-gujarat-rajasthan-mp" },
  { id: "north", label: "North India", href: "/copper-tubes-north-india" },
  { id: "east", label: "East & Central India", href: "/copper-tubes-east-central-india" },
  { id: "ne", label: "North East India", href: "/copper-tubes-north-east-india" },
  { id: "south", label: "South India", href: "/copper-tubes-south-india" },
];

const ZONE_HREF = Object.fromEntries(ZONES.map((z) => [z.id, z.href]));

/* Homepage "Where we supply" section: an India map split into the six supply
   zones. Hovering a zone on the map or in the list highlights it in copper;
   clicking either opens that zone's page. The list rows are real links, so
   crawlers and keyboard users get the same paths; the map itself is
   decorative for assistive tech. Plain inline SVG, no library. */
const SupplyMap = () => {
  const [activeZone, setActiveZone] = useState(null);
  const navigate = useNavigate();

  return (
    <section className="w-full bg-white py-15 md:py-24">
      <div className="mx-auto grid max-w-[1140px] grid-cols-1 items-center gap-12 px-6 md:px-12 lg:grid-cols-2 lg:gap-16">
        {/* Left: copy and zone list */}
        <div>
          <span className="eyebrow-2 mb-1 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">
            Where We Supply
          </span>
          <h2 className="h2 mb-4 tracking-tight text-[#272727]">
            Copper Supply Across India
          </h2>
          <p className="p2 mb-8 font-albert leading-[1.7] text-[#4B5563]">
            Direct from our Umbergaon factory to all 28 states and 8 union
            territories. Dispatch in 7 to 10 days.
          </p>

          <ul onMouseLeave={() => setActiveZone(null)}>
            {ZONES.map((zone) => (
              <li key={zone.id}>
                <Link
                  to={zone.href}
                  onMouseEnter={() => setActiveZone(zone.id)}
                  onFocus={() => setActiveZone(zone.id)}
                  onBlur={() => setActiveZone(null)}
                  className="group flex items-center justify-between py-[14px]"
                >
                  <span
                    className={`font-albert text-[17px] tracking-wide transition-colors duration-200 ${
                      activeZone === zone.id ? "text-[#C68344]" : "text-[#373737]"
                    }`}
                  >
                    {zone.label}
                  </span>
                  <GoArrowRight
                    size={20}
                    className={`transition-[color,transform] duration-200 ${
                      activeZone === zone.id
                        ? "translate-x-1 text-[#C68344]"
                        : "text-[#373737]/50"
                    }`}
                  />
                </Link>
                <div className="h-[1px] w-full bg-[#141C3A]/15" />
              </li>
            ))}
            <li>
              <Link
                to="/copper-tubes-export"
                className="group flex items-center justify-between py-[14px]"
              >
                <span className="font-albert text-[17px] tracking-wide text-[#373737] transition-colors duration-200 group-hover:text-[#C68344]">
                  Export Enquiries
                </span>
                <GoArrowRight
                  size={20}
                  className="text-[#373737]/50 transition-[color,transform] duration-200 group-hover:translate-x-1 group-hover:text-[#C68344]"
                />
              </Link>
            </li>
          </ul>
        </div>

        {/* Right: map */}
        <div className="mx-auto w-full max-w-[460px]">
          <svg
            viewBox={`-10 -10 ${MAP_WIDTH + 20} ${MAP_HEIGHT + 20}`}
            className="h-auto w-full"
            aria-hidden="true"
            onMouseLeave={() => setActiveZone(null)}
          >
            {STATES.map((state) => (
              <path
                key={state.name}
                d={state.d}
                fill={activeZone === state.zone ? "#C68344" : "#E3E6EB"}
                stroke="#FFFFFF"
                strokeWidth="1"
                strokeLinejoin="round"
                className="cursor-pointer transition-[fill] duration-200"
                onMouseEnter={() => setActiveZone(state.zone)}
                onClick={() => navigate(ZONE_HREF[state.zone])}
              />
            ))}

            {/* Factory marker: Umbergaon, Gujarat */}
            <g pointerEvents="none">
              <circle cx={FACTORY_POINT.x} cy={FACTORY_POINT.y} r="11" fill="#19234D" fillOpacity="0.15" />
              <circle cx={FACTORY_POINT.x} cy={FACTORY_POINT.y} r="5" fill="#19234D" stroke="#FFFFFF" strokeWidth="2" />
            </g>
          </svg>

          <div className="mt-4 flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 font-albert text-[13px] text-[#4B5563]">
              <span className="inline-block h-[10px] w-[10px] rounded-full bg-[#19234D]" />
              Factory, Umbergaon, Gujarat
            </span>
            {/* Attribution required by the map data's CC BY 4.0 licence. */}
            <a
              href="https://github.com/datameet/maps"
              target="_blank"
              rel="noopener noreferrer"
              className="font-albert text-[11px] text-[#9CA3AF] hover:underline"
            >
              Map data: DataMeet, CC BY 4.0
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SupplyMap;
