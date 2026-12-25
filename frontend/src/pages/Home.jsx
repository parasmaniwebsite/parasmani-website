import AboutStats from "../components/AboutStats";
import BrandsServed from "../components/BrandsServed";
import FeaturesSection from "../components/FeaturesSection";
import ManufacturerSection from "../components/ManufacturerSection";
import HeroFilm from "../components/HeroFilm";
import HVACSolutions from "../components/HVACsolutions";
import InsightsSection from "../components/InsightsSection";
import ProductsSection from "../components/ProductsSection";
import Apollo from "../components/Apollo";

const Home = () => {
  return (
    <div className="w-full relative overflow-x-clip min-h-screen">
      <HeroFilm />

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
