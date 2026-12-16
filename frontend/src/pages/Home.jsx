import AboutStats from "../components/AboutStats";
import BrandsServed from "../components/BrandsServed";
import FeaturesSection from "../components/FeaturesSection";
import Hero from "../components/Hero";
import HVACSolutions from "../components/HVACsolutions";
import InsightsSection from "../components/InsightsSection";
import ProductsSection from "../components/ProductsSection";
import Apollo from "../components/Apollo";

/* Served from public/ at a fixed path rather than imported: Vite content-
   hashes bundled assets, and an indexable video needs a stable, crawlable
   URL that public/sitemap.xml and the VideoObject markup can both name. */
const mainVideo = "/videos/copper-product-range.mp4";
const mainVideoPoster = "/videos/copper-product-range-poster.jpg";

const Home = () => {
  return (
    <div className="w-full relative overflow-x-clip min-h-screen">

      {/* Hero stage: one viewport tall, less the 65px sticky navbar above it.
          The copy sits at the bottom and the video takes the space above it,
          so the eyebrow, heading, paragraph and buttons stay above the fold at
          any height. The copy used to overlay the lower part of a full-stage
          video, which only worked while that part was the frame's white
          padding: on wide, short windows (most laptops, any zoomed-in desktop)
          the copy covered up to 30% of the frame and cut the product off. */}
      <div className="relative flex h-[calc(100svh-65px)] min-h-[420px] w-full flex-col overflow-clip">
        <section className="relative min-h-[90px] flex-1 overflow-clip">
          {/* Measured across the loop, the product spans 13.6% to 82.8% of the
              frame height; the rest is white padding. On landscape screens and
              from lg up, the element runs from 14% above this box to 116% of
              its height and contain-fits the frame inside it. Whether the frame
              ends up height- or width-limited, that keeps the product's top and
              bottom inside the box with a few percent to spare, so only padding
              is ever clipped, and on a 1920px-wide desktop the product is the
              same size as before.
              Portrait phones keep cover, which shows the product larger there.
              brightness-[1.03] lifts the frame's 253 grey padding to the page's
              pure white so the video does not read as a box; the copper shifts
              by an amount you cannot see. The source also carries a darker
              last pixel column (235) that showed as a hairline wherever the
              frame ends inside the page; object-view-box trims 2px off each
              side (Chromium only; other browsers ignore it). */}
          {/* `poster` is the video's own first frame, so nothing jumps when
              autoplay starts. It doubles as the VideoObject thumbnail, which
              Google requires and this 3.5 MB file otherwise made the visitor
              wait on: until now the hero was an empty box while it buffered. */}
          <video
            src={mainVideo}
            poster={mainVideoPoster}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 h-full w-full py-20 object-cover brightness-[1.03] [object-view-box:inset(0_2px)] landscape:top-[-14%] landscape:h-[130%] landscape:py-0 landscape:object-contain lg:top-[-14%] lg:h-[130%] lg:py-0 lg:object-contain"
          />
        </section>

        <div className="relative z-10 w-full shrink-0 overflow-x-hidden">
          <Hero />
        </div>
      </div>

      {/* Page Section Block Components */}
      <ProductsSection />
      <FeaturesSection />
      <BrandsServed />
      <AboutStats />
      <InsightsSection />
      <HVACSolutions />
      <Apollo />
    </div>
  );
};

export default Home;
