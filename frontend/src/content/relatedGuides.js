/**
 * Blog posts linked from the product, industry, quality and tool pages.
 *
 * Google finds and trusts a post sooner when ordinary pages link to it, and
 * these pages had no blog links at all. Written out here rather than fetched, so
 * the links are in the HTML from the start and the pages load nothing extra.
 *
 * A post's address must match Admin → Blogs. The build prints a warning for any
 * address here that no longer exists (scripts/prerender.js).
 */
const GUIDES = {
  uae: {
    slug: "copper-tube-manufacturer-in-india-for-uae-and-gcc-buyers",
    label: "Export guide",
    title: "Buying Copper Tube from India for the UAE and GCC",
  },
  africa: {
    slug: "medical-gas-copper-tube-manufacturer-in-india-for-kenya-and-africa",
    label: "Export guide",
    title: "Medical Gas Copper Tube for Kenya and Africa",
  },
  en13348: {
    slug: "en-13348-medical-gas-copper-tube-what-the-standard-demands-and-why-there-s-no-margin-for-error",
    label: "Standards",
    title: "EN 13348 Medical Gas Copper Tube: What It Demands",
  },
  weightFormula: {
    slug: "copper-pipe-weight-formula-how-to-calculate-kg-per-metre-with-a-chart",
    label: "Technical guide",
    title: "Copper Pipe Weight Formula: kg per Metre, with Chart",
  },
  gaugeChart: {
    slug: "copper-pipe-gauge-chart-swg-to-mm-for-ac-and-refrigeration-tubes",
    label: "Technical guide",
    title: "Copper Pipe Gauge Chart: SWG to mm for AC Tubes",
  },
  pancakeOrStraight: {
    slug: "pancake-coil-vs-straight-length-copper-tube-which-one-do-you-need",
    label: "Buyer's guide",
    title: "Pancake Coil vs Straight Copper Tube: Which to Use",
  },
  softOrHard: {
    slug: "soft-vs-hard-drawn-copper-tube-which-temper-to-use-and-why",
    label: "Technical guide",
    title: "Soft vs Hard Drawn Copper Tube: Which Temper to Use",
  },
  install: {
    slug: "how-to-install-copper-tubes-for-ac-and-refrigeration-a-10-step-guide",
    label: "Installer's guide",
    title: "How to Install AC Copper Tubes: A 10-Step Guide",
  },
  reuse: {
    slug: "can-you-reuse-old-copper-pipe-when-changing-your-ac-an-honest-answer",
    label: "Buyer's guide",
    title: "Can You Reuse Old Copper Pipe for a New AC?",
  },
  materials: {
    slug: "copper-aluminium-or-cpvc-what-actually-belongs-in-indian-hvac-and-plumbing-lines",
    label: "Comparison",
    title: "Copper vs Aluminium vs CPVC for HVAC and Plumbing",
  },
  plumbingCost: {
    slug: "is-copper-plumbing-really-too-expensive-the-true-cost-of-water-pipes-in-indian-homes",
    label: "Cost guide",
    title: "Is Copper Plumbing Expensive? True Cost for Indian Homes",
  },
  cheapTubes: {
    slug: "why-cheap-copper-tubes-cost-more-than-premium-ones",
    label: "Cost guide",
    title: "Why Cheap Copper Tubes Cost More Than Premium Ones",
  },
  vrfDesign: {
    slug: "designing-reliable-vrf-and-vrv-refrigerant-piping-systems",
    label: "VRF / VRV",
    title: "Designing Reliable VRF and VRV Refrigerant Piping",
  },
  kSeries: {
    slug: "ptp-k-series-a-dedicated-copper-tube-line-for-vrf-and-vrv-systems",
    label: "VRF / VRV",
    title: "PTP K-Series: Our Copper Tube Line for VRF Systems",
  },
  premium: {
    slug: "what-makes-a-premium-copper-tube-the-manufacturing-details-most-buyers-never-see",
    label: "Manufacturing",
    title: "What Makes a Premium Copper Tube?",
  },
  failures: {
    slug: "why-copper-tubes-fail-the-problems-that-start-long-before-installation",
    label: "Technical guide",
    title: "Why Copper Tubes Fail: Causes and Prevention",
  },
  qualityLab: {
    slug: "inside-our-quality-lab-every-test-a-premium-copper-tube-must-pass-before-dispatch",
    label: "Inside the plant",
    title: "Inside Our Copper Tube Quality Lab",
  },
  qualityTests: {
    slug: "copper-tube-quality-tests-every-test-that-matters-and-why-some-manufacturers-skip-them",
    label: "Quality control",
    title: "Copper Tube Quality Tests: Every Test That Matters",
  },
  dataCentre: {
    slug: "hard-drawn-copper-tubes-delivered-in-8-days-for-a-delhi-data-centre",
    label: "Case study",
    title: "Data Centre Copper Tubes: Ready in 8 Days, Delhi",
  },
  delivery: {
    slug: "from-order-to-site-how-we-deliver-copper-tube-project-orders-on-time",
    label: "Project delivery",
    title: "How We Deliver Copper Tube Project Orders On Time",
  },
  coasts: {
    slug: "copper-tube-on-india-s-coasts-salt-humidity-and-what-the-monsoon-does-to-a-refrigerant-line",
    label: "Applications",
    title: "Copper Tube on India's Coasts: Salt, Humidity, Monsoon",
  },
  copperPrice: {
    slug: "copper-crosses-14-500-a-tonne-what-it-means-for-copper-tube-buyers-in-india",
    label: "Market update",
    title: "Copper Above $14,500 a Tonne: What Buyers Should Know",
  },
  copperMarket: {
    slug: "the-global-copper-market-explained-lme-supply-chains-and-price-volatility",
    label: "Market guide",
    title: "Global Copper Market Explained: LME and Prices",
  },
};

const g = GUIDES;

export const RELATED_GUIDES = {
  "/straight-copper-tubes": [g.softOrHard, g.pancakeOrStraight, g.uae],
  "/pancake-copper-coil": [g.pancakeOrStraight, g.gaugeChart, g.reuse],
  "/copper-fittings": [g.install, g.vrfDesign, g.failures],
  "/hvac-refrigeration": [g.vrfDesign, g.kSeries, g.install],
  "/medical-gas": [g.en13348, g.africa, g.qualityLab],
  "/household-fuel-gas": [g.softOrHard, g.failures, g.qualityTests],
  "/plumbing-water-supply": [g.plumbingCost, g.materials, g.cheapTubes],
  "/industrial-process-application": [g.coasts, g.dataCentre, g.delivery],
  "/quality": [g.qualityLab, g.qualityTests, g.premium],
  "/weight-calculator": [g.weightFormula, g.gaugeChart, g.copperPrice],
  "/copper-estimator": [g.copperPrice, g.copperMarket, g.delivery],
};

export const RELATED_GUIDE_SLUGS = Object.values(GUIDES).map((guide) => guide.slug);
