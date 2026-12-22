import AboutStats from "../components/AboutStats";
import BrandsServed from "../components/BrandsServed";
import FeaturesSection from "../components/FeaturesSection";
import ManufacturerSection from "../components/ManufacturerSection";
import Hero from "../components/Hero";
import HVACSolutions from "../components/HVACsolutions";
import InsightsSection from "../components/InsightsSection";
import ProductsSection from "../components/ProductsSection";
import Apollo from "../components/Apollo";

/* Served from public/ at a fixed path rather than imported: Vite content-
   hashes bundled assets, and an indexable video needs a stable, crawlable
   URL that public/sitemap.xml and the VideoObject markup can both name. */
const mainVideo = "/videos/copper-product-range.mp4";
const mainVideoMobile = "/videos/copper-product-range-mobile.mp4";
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
              The video and its poster are encoded with a pure white (255)
              background so they blend into the page on every browser. The
              original's background was 252 grey and showed as a box; a CSS
              brightness filter could not fix that reliably, since Safari
              renders filtered video differently. If the video is replaced,
              keep its background exactly white. */}
          {/* `poster` is the video's own first frame, so nothing jumps when
              autoplay starts. It doubles as the VideoObject thumbnail, which
              Google requires and this 2.6 MB file otherwise made the visitor
              wait on: until now the hero was an empty box while it buffered. */}
          <video
            poster={mainVideoPoster}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 h-full w-full py-20 object-cover landscape:top-[-14%] landscape:h-[130%] landscape:py-0 landscape:object-contain lg:top-[-14%] lg:h-[130%] lg:py-0 lg:object-contain"
          >
            {/* Same video at 1600px for phones: 0.4 MB instead of 2.6 MB. */}
            <source src={mainVideoMobile} type="video/mp4" media="(max-width: 767px)" />
            <source src={mainVideo} type="video/mp4" />
          </video>
        </section>

        <div className="relative z-10 w-full shrink-0 overflow-x-hidden">
          <Hero />
        </div>
      </div>

      {/* Page Section Block Components */}
      <ProductsSection />
      <FeaturesSection />
      <ManufacturerSection />
      <BrandsServed />
      <AboutStats />
      <InsightsSection />
      <HVACSolutions />
      <Apollo />
    </div>
  );
};

export default Home;
