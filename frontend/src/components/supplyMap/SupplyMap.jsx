import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoArrowRight } from "react-icons/go";
import { MAP_WIDTH, MAP_HEIGHT, FACTORY_POINT, STATES } from "./indiaStates";

/* Supply zones, in the same order and with the same labels as the "Where we
   supply" list in Navbar.jsx. Each links to its region page
   (pages/regions/regionPages.js). Export has no shape on the map.

   `tint` is the zone's resting colour on phones and tablets, where there is
   no hover: six copper shades, ordered so that neighbouring zones differ. */
const ZONES = [
  { id: "mh", label: "Maharashtra & Goa", href: "/copper-tubes-maharashtra-goa", tint: "#D9A776" },
  { id: "gj", label: "Gujarat, Rajasthan & MP", href: "/copper-tubes-gujarat-rajasthan-mp", tint: "#EBCFB4" },
  { id: "north", label: "North India", href: "/copper-tubes-north-india", tint: "#D09357" },
  { id: "east", label: "East & Central India", href: "/copper-tubes-east-central-india", tint: "#E2BB95" },
  { id: "ne", label: "North East India", href: "/copper-tubes-north-east-india", tint: "#C68344" },
  { id: "south", label: "South India", href: "/copper-tubes-south-india", tint: "#F3E3D3" },
];

const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z]));

const COPPER = "#C68344";
const GREY = "#E3E6EB";

/* Below lg the section stacks, and the map shows every zone in its tint so it
   reads without hover. */
const COMPACT_QUERY = "(max-width: 1023px)";
/* On touch screens a tap on the map selects a zone instead of leaving the
   page, so the visitor sees which zone it is before opening it from the list. */
const TOUCH_QUERY = "(hover: none)";

/* Export view: hovering "Export Enquiries" zooms the map out from India to
   the world. The world outline (worldMap.js, ~12 KB gzip) is loaded only
   when the visitor's pointer first comes near the map.

   Everything is drawn in India-map units. The world layer is placed so that
   India's box in the world outline sits on the India map; the "camera" (a
   CSS transform on one group) then either shows India at full size or
   shrinks everything so the whole world fits the same frame. */
const VIEW_W = MAP_WIDTH + 20; // matches the viewBox below
const VIEW_H = MAP_HEIGHT + 20;

const worldLayout = (world) => {
  const box = world.WORLD_INDIA_BOX;
  // World units -> India-map units, uniform scale, India boxes centred.
  const s = Math.min(MAP_WIDTH / box.w, MAP_HEIGHT / box.h);
  const tx = MAP_WIDTH / 2 - (box.x + box.w / 2) * s;
  const ty = MAP_HEIGHT / 2 - (box.y + box.h / 2) * s;
  // Camera for the world view: fit the whole world (in India units) into
  // the frame, centred vertically.
  const c = VIEW_W / (world.WORLD_WIDTH * s);
  const camX = -10 - tx * c;
  const camY = -10 + (VIEW_H - world.WORLD_HEIGHT * s * c) / 2 - ty * c;
  return { s, tx, ty, c, camX, camY };
};

const useMedia = (query) => {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
};

/* Homepage "Where we supply" block, inside the "Made in India" section
   (ManufacturerSection.jsx): an India map split into the six supply zones,
   plus a list of the zones linking to their pages.

   Desktop: grey map; hovering a zone on the map or in the list colours it
   copper, and clicking either opens that zone's page.
   Phones/tablets: map sits between the intro and the list, every zone shows
   its tint, and each list row carries a matching dot. Tapping a zone on the
   map highlights it and its row; the row opens the page.

   The list rows are real links, so crawlers and keyboard users get the same
   paths; the map itself is decorative for assistive tech. Plain inline SVG,
   no library. */
const SupplyMap = () => {
  const [activeZone, setActiveZone] = useState(null);
  const [world, setWorld] = useState(null);
  const [exportView, setExportView] = useState(false);
  const navigate = useNavigate();
  const isCompact = useMedia(COMPACT_QUERY);
  const isTouch = useMedia(TOUCH_QUERY);

  const fillFor = (zoneId) => {
    if (exportView && world) return COPPER; // India stands out on the world map
    if (activeZone) return activeZone === zoneId ? COPPER : GREY;
    return isCompact ? ZONE_BY_ID[zoneId].tint : GREY;
  };

  const onMapClick = (zoneId) => {
    if (isTouch) {
      setActiveZone((current) => (current === zoneId ? null : zoneId));
    } else {
      navigate(ZONE_BY_ID[zoneId].href);
    }
  };

  // Hover handlers only on real pointers: on touch screens the emulated
  // mouseenter would fight the tap-to-select state.
  const hover = (zoneId) => (isTouch ? undefined : () => setActiveZone(zoneId));
  const clearHover = isTouch ? undefined : () => setActiveZone(null);

  // Fetch the world outline the first time a pointer comes near the map.
  const loadWorld = () => {
    if (world || isTouch) return;
    import("./worldMap.js").then((m) => setWorld(m));
  };
  const showWorld = isTouch ? undefined : () => {
    loadWorld();
    setExportView(true);
  };
  const hideWorld = isTouch ? undefined : () => setExportView(false);

  const zoomed = exportView && world;
  const L = world ? worldLayout(world) : null;
  // Camera: identity for India, shrink-to-world for the export view.
  // (transform-box: view-box puts the transform origin at user-space 0,0.)
  const camera = zoomed ? `matrix(${L.c}, 0, 0, ${L.c}, ${L.camX}, ${L.camY})` : "matrix(1, 0, 0, 1, 0, 0)";
  const markerAt = zoomed
    ? `translate(${L.c * FACTORY_POINT.x + L.camX}px, ${L.c * FACTORY_POINT.y + L.camY}px)`
    : `translate(${FACTORY_POINT.x}px, ${FACTORY_POINT.y}px)`;

  return (
    <div className="mt-10 border-t border-[#141C3A]/10 pt-10 md:mt-12 md:pt-12" onMouseEnter={loadWorld}>
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:grid-rows-[auto_auto] lg:gap-x-16 lg:gap-y-0">
        {/* Intro */}
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <h3 className="eyebrow-2 mb-3 block font-albert uppercase tracking-[0.3em] text-[#C43A26]">
            Where We Supply
          </h3>
          <p className="p2 font-albert leading-[1.7] text-[#4B5563] lg:mb-8">
            Direct from our Umbergaon factory to all 28 states and 8 union
            territories. Dispatch in 7 to 10 days.
          </p>
        </div>

        {/* Map: between intro and list when stacked, right column on desktop */}
        <div className="mx-auto w-full max-w-[260px] sm:max-w-[320px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[460px]">
          <svg
            viewBox={`-10 -10 ${MAP_WIDTH + 20} ${MAP_HEIGHT + 20}`}
            className="h-auto w-full"
            aria-hidden="true"
            onMouseLeave={clearHover}
          >
            {/* Camera group: India at full size, or the whole world. */}
            <g
              className="transition-transform duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none [transform-box:view-box] [transform-origin:0_0]"
              style={{ transform: camera }}
            >
              {world && (
                <g transform={`translate(${L.tx} ${L.ty}) scale(${L.s})`}>
                  <path
                    d={world.WORLD_PATH}
                    fill={GREY}
                    stroke="#FFFFFF"
                    strokeWidth="0.6"
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    className={`transition-opacity duration-700 motion-reduce:transition-none ${zoomed ? "opacity-100" : "opacity-0"}`}
                    pointerEvents="none"
                  />
                </g>
              )}

              {STATES.map((state) => (
                <path
                  key={state.name}
                  d={state.d}
                  fill={fillFor(state.zone)}
                  stroke="#FFFFFF"
                  strokeWidth={zoomed ? 0 : 1}
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                  className="cursor-pointer transition-[fill,stroke-width] duration-200"
                  onMouseEnter={hover(state.zone)}
                  onClick={() => onMapClick(state.zone)}
                />
              ))}
            </g>

            {/* Factory marker: Umbergaon, Gujarat. Kept outside the camera so
                it stays the same size in the world view. */}
            <g
              pointerEvents="none"
              className="transition-transform duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none [transform-box:view-box] [transform-origin:0_0]"
              style={{ transform: markerAt }}
            >
              <circle
                r="7"
                fill="#19234D"
                className="animate-factory-pulse [transform-box:fill-box] [transform-origin:center]"
              />
              <circle r="11" fill="#19234D" fillOpacity="0.15" />
              <circle r="5" fill="#19234D" stroke="#FFFFFF" strokeWidth="2" />
            </g>
          </svg>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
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

        {/* Zone list */}
        <ul
          className="lg:col-start-1 lg:row-start-2 lg:self-start"
          onMouseLeave={clearHover}
        >
          {ZONES.map((zone) => {
            const isActive = activeZone === zone.id;
            return (
              <li key={zone.id}>
                <Link
                  to={zone.href}
                  onMouseEnter={hover(zone.id)}
                  onFocus={() => setActiveZone(zone.id)}
                  onBlur={() => setActiveZone(null)}
                  className="flex items-center justify-between py-[14px]"
                >
                  <span className="flex items-center gap-3">
                    {/* Colour key for the tinted map; desktop map is grey */}
                    <span
                      className="inline-block h-[10px] w-[10px] shrink-0 rounded-full lg:hidden"
                      style={{ backgroundColor: isActive ? COPPER : zone.tint }}
                    />
                    <span
                      className={`font-albert text-[17px] tracking-wide transition-colors duration-200 ${
                        isActive ? "text-[#C68344]" : "text-[#373737]"
                      }`}
                    >
                      {zone.label}
                    </span>
                  </span>
                  <GoArrowRight
                    size={20}
                    className={`transition-[color,transform] duration-200 ${
                      isActive ? "translate-x-1 text-[#C68344]" : "text-[#373737]/50"
                    }`}
                  />
                </Link>
                <div className="h-[1px] w-full bg-[#141C3A]/15" />
              </li>
            );
          })}
          <li>
            <Link
              to="/copper-tubes-export"
              onMouseEnter={showWorld}
              onMouseLeave={hideWorld}
              onFocus={() => {
                loadWorld();
                setExportView(true);
              }}
              onBlur={() => setExportView(false)}
              className="group flex items-center justify-between py-[14px]"
            >
              <span className="flex items-center gap-3">
                <span className="inline-block h-[10px] w-[10px] shrink-0 lg:hidden" />
                <span className="font-albert text-[17px] tracking-wide text-[#373737] transition-colors duration-200 group-hover:text-[#C68344]">
                  Export Enquiries
                </span>
              </span>
              <GoArrowRight
                size={20}
                className="text-[#373737]/50 transition-[color,transform] duration-200 group-hover:translate-x-1 group-hover:text-[#C68344]"
              />
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default SupplyMap;
