// Writes smaller copies of the large photos phones load, next to each original:
// hero.webp -> hero-800.webp. Pages offer both through srcSet, and the browser
// picks. Run it again after replacing one of these images:
//
//   node scripts/phone-images.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/assets");

const IMAGES = {
  "homePage/pancake-coils": [800],
  "homePage/SCT-BLUE-Photoroom": [800],
  "homePage/PC-BLUE-Photoroom": [800],
  "homePage/CF-BLUE-Photoroom": [800],
  "products/sct/sct-hero-image": [800, 1200],
  "products/sct/applicationImg1": [800],
  "products/sct/applicationImg2": [800],
  "products/sct/applicationImg3": [800],
  "products/sct/applicationImg4": [800],
  "products/sct/applicationImg5-jpg": [800],
  "products/pancake/applicationsImg3": [800],
  "industries/HVAC/hero": [800, 1200],
  "industries/HVAC/hero2img": [800, 1200],
  "industries/medicalGas/heroImg": [800, 1200],
  "industries/medicalGas/hero2Img": [800, 1200],
  "industries/household/heroImg1": [800, 1200],
  "industries/household/heroImg2": [800, 1200],
  "industries/PlumbingAndWaterSupply/heroImg1": [800, 1200],
  "industries/PlumbingAndWaterSupply/heroImg2": [800, 1200],
  "industries/IndustrialAndProcessApplications/heroImg1": [800, 1200],
  "industries/IndustrialAndProcessApplications/heroImg2": [800, 1200],
  "regions/mumbai-sea-link": [800],
  "regions/ahmedabad-atal-bridge": [800],
  "regions/delhi-india-gate": [800],
  "regions/kolkata-howrah-bridge": [800],
  "regions/bengaluru-vidhana-soudha": [800],
  "regions/northeast-tea-garden": [800],
  "regions/export-container-port": [800],
  "footer/footer_piping_art": [560],
};

for (const [name, widths] of Object.entries(IMAGES)) {
  const source = path.join(ASSETS, `${name}.webp`);
  const { width } = await sharp(source).metadata();
  for (const w of widths) {
    if (w >= width) throw new Error(`${name} is only ${width}px wide`);
    const { size } = await sharp(source).resize({ width: w }).webp({ quality: 82 }).toFile(path.join(ASSETS, `${name}-${w}.webp`));
    console.log(`${name}-${w}.webp (from ${width}px): ${Math.round(size / 1024)} KB`);
  }
}
