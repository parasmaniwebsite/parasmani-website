/**
 * Regional landing pages: one entry per zone, rendered by RegionPage.jsx.
 *
 * This file is plain data (no JSX, no image imports) because seo/schema.js and
 * seo/faqSources.js read it too, so the visible page, its FAQPage markup and
 * its Service/areaServed markup always come from the same source.
 *
 * Zone split agreed with the owner (Dec 2026):
 *   Maharashtra & Goa | Gujarat, Rajasthan & MP | North | East & Central | South
 * plus North East India (all eight states) and Export, which uses the same template with countries (placeType
 * "Country") in place of cities.
 *
 * Facts rules (owner, Dec 2026):
 *  - Madhukar Impex (Borivali East, Mumbai) is the dealer for Maharashtra and
 *    Goa and holds stock. Never call them "authorised", "exclusive" or
 *    "official": there is no agreement saying so. Only Madhukar is named.
 *  - Everywhere else is direct from the Umbergaon factory: dispatch in 7 to 10
 *    days, minimum order 300 kg. Transit time is never promised; it is
 *    confirmed with the quote.
 *  - Projects: site names the owner has supplied, shown inside the city card
 *    named by `group` (must match a cityGroups name). No dealer names other
 *    than Madhukar.
 *  - Cities: keep each card to the main 4-8 towns plus any town with a named
 *    site. Long town lists read as keyword stuffing to Google; the pan-India
 *    banner covers everywhere else.
 *  - Do not add a claim that is not true for the whole zone. If a zone gets a
 *    dealer, change its `routes` and FAQs here and nothing else.
 *
 * Every page must be added in four more places when created: App.jsx is
 * automatic (it maps this list), but pageMeta.js, public/sitemap.static.xml
 * and the About menu in components/Navbar.jsx are written by hand.
 */

const DIRECT_ROUTE = {
  eyebrow: "Direct from factory",
  title: "From our Umbergaon plant",
  points: [
    "Dispatch in 7 to 10 days",
    "Minimum order 300 kg",
    "Best for projects, OEMs and bulk orders",
    "Medical gas tubes to EN 13348 with batch test certificates",
  ],
};

const HOW_TO_ORDER_ROUTE = {
  eyebrow: "How to order",
  title: "Send us your sizes and quantity",
  points: [
    "Enquire by form, phone or WhatsApp",
    "We quote direct from the factory",
    "Transit time to your site is confirmed with the quote",
    "Every enquiry is answered by our own sales team",
  ],
};

const MANUFACTURER = ["Manufacturer", "Parasmani Tubes Copper Pvt. Ltd., Umbergaon, Gujarat"];
const PRODUCTS = ["Products", "Seamless straight copper tubes, pancake coils and copper fittings"];
const MEDICAL = ["Medical gas", "Tubes to EN 13348 with batch test certificates"];
const DIRECT_ONLY = ["How to buy", "Direct from our Umbergaon factory"];
const DISPATCH = ["Dispatch", "7 to 10 days from the factory, minimum order 300 kg"];

const faqLeadTime = (id, area) => ({
  id,
  question: `How long does delivery to ${area} take?`,
  answer: `Orders are dispatched from our Umbergaon factory in 7 to 10 days, depending on sizes and quantity. Transit time depends on the destination, and we confirm it with your quote.`,
});

const faqMinimum = (id) => ({
  id,
  question: "Is there a minimum order quantity?",
  answer:
    "Orders direct from the factory start at 300 kg. If you need less, send your sizes anyway and we will tell you the best way to buy.",
});

const faqMedical = (id, area) => ({
  id,
  question: `Do you supply hospital and medical gas projects in ${area}?`,
  answer:
    "Yes. Medical gas copper tubes made to EN 13348 are supplied direct from the factory for hospital and MGPS projects, with batch mill test certificates. Mention your documentation needs when you enquire.",
});

export const REGION_PAGES = [
  {
    path: "/copper-tubes-maharashtra-goa",
    menuLabel: "Maharashtra & Goa",
    image: "maharashtra",
    eyebrow: "Maharashtra & Goa",
    h1: "Copper Tubes, Coils and Fittings in Maharashtra and Goa",
    intro:
      "Parasmani makes seamless copper tubes in Umbergaon, on the Gujarat–Maharashtra border, about 160 km from Mumbai. Buy from ready stock through our dealer Madhukar Impex in Mumbai, or order direct from the factory with dispatch in 7 to 10 days.",
    glance: [
      MANUFACTURER,
      PRODUCTS,
      ["Ready stock", "Madhukar Impex, Borivali East, Mumbai"],
      ["Direct from factory", "Dispatch in 7 to 10 days, minimum order 300 kg"],
      MEDICAL,
      ["Coverage", "All of Maharashtra and Goa. We deliver across India."],
    ],
    buyTitle: "Two ways to buy",
    buyIntro:
      "Every enquiry comes to us first. We supply from dealer stock or direct from the factory, whichever suits your quantity and timeline.",
    routes: [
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
      DIRECT_ROUTE,
    ],
    productsTitle: "Made in Umbergaon. Supplied across the state.",
    dealerRange: {
      title: "Complete HVAC material from one dealer",
      intro:
        "Alongside Parasmani copper, Madhukar Impex stocks the materials an HVAC site needs, so tubes, insulation and accessories arrive together.",
      items: [
        { name: "K-Flex insulation", detail: "Tubes, sheets, clad and K-Fonik acoustic" },
        { name: "Insulation adhesive and tape", detail: "For sealing joints and seams" },
        { name: "Brazing rods", detail: "For copper-to-copper joints" },
        { name: "RR Kabel cables", detail: "Flexible and shielded" },
        { name: "Prince PVC drain pipe", detail: "Pipes, fittings and solvent" },
      ],
      note: "K-Flex, RR Kabel and Prince are trademarks of their respective owners. Madhukar Impex is an independent dealer.",
    },
    citiesIntro:
      "Copper tubes, coils and fittings for HVAC, refrigeration, medical gas and plumbing projects across Maharashtra and Goa.",
    states: ["Maharashtra", "Goa"],
    cityGroups: [
      { name: "Mumbai Metropolitan Region", state: "Maharashtra", cities: ["Mumbai", "Thane", "Navi Mumbai", "Bhiwandi", "Kalyan-Dombivli", "Vasai-Virar", "Palghar", "Panvel"] },
      { name: "Pune region", state: "Maharashtra", cities: ["Pune", "Pimpri-Chinchwad", "Chakan", "Talegaon", "Ranjangaon", "Baramati"] },
      { name: "North Maharashtra", state: "Maharashtra", cities: ["Nashik", "Sinnar", "Jalgaon", "Dhule", "Ahilyanagar (Ahmednagar)"] },
      { name: "Marathwada", state: "Maharashtra", cities: ["Chhatrapati Sambhajinagar (Aurangabad)", "Jalna", "Nanded", "Latur"] },
      { name: "Vidarbha", state: "Maharashtra", cities: ["Nagpur", "Butibori", "Amravati", "Akola", "Chandrapur", "Gadchiroli"] },
      { name: "Western Maharashtra and Konkan", state: "Maharashtra", cities: ["Kolhapur", "Sangli", "Satara", "Solapur", "Ratnagiri"] },
      { name: "Goa", state: "Goa", cities: ["Panaji", "Margao", "Vasco da Gama", "Mapusa", "Verna"] },
    ],
    projects: [
      { name: "Bloomberg", city: "Mumbai", group: "Mumbai Metropolitan Region" },
      { name: "ICICI", city: "Mumbai", group: "Mumbai Metropolitan Region" },
      { name: "Civil Hospital", city: "Thane", group: "Mumbai Metropolitan Region" },
      { name: "Oberoi Sky City", city: "Mumbai", group: "Mumbai Metropolitan Region" },
      { name: "Ginger Hotel", city: "Mumbai", group: "Mumbai Metropolitan Region" },
      { name: "Dakshinayan", city: "Mumbai", group: "Mumbai Metropolitan Region" },
      { name: "Fujitsu", city: "Talawade, Pune", group: "Pune region" },
      { name: "Engineering College", city: "Pimpri, Pune", group: "Pune region" },
      { name: "Vodafone", city: "Kolhapur", group: "Western Maharashtra and Konkan" },
      { name: "Lloyds Metals", city: "Hedri, Gadchiroli", group: "Vidarbha" },
      { name: "Medewar Hotel", city: "Nanded", group: "Marathwada" },
    ],
    faqs: [
      {
        id: "mh-faq-1",
        question: "Is Parasmani copper tube available from stock in Maharashtra?",
        answer:
          "Yes. Madhukar Impex in Borivali East, Mumbai, our dealer for Maharashtra and Goa, holds ready stock of Parasmani copper tubes, pancake coils and copper fittings. Send your enquiry to us and we will connect you with them for stock orders.",
      },
      {
        id: "mh-faq-2",
        question: "What is the lead time for orders direct from the factory?",
        answer:
          "Direct orders from our Umbergaon plant are typically dispatched in 7 to 10 days, depending on sizes and quantity. Umbergaon sits on the Gujarat–Maharashtra border, so deliveries to Mumbai, Thane and Palghar are short hauls.",
      },
      {
        id: "mh-faq-3",
        question: "Is there a minimum order quantity?",
        answer:
          "Orders direct from the factory start at 300 kg. For smaller or urgent quantities, buy from ready stock through our dealer Madhukar Impex.",
      },
      {
        id: "mh-faq-4",
        question: "Do you supply hospital and medical gas projects in Maharashtra and Goa?",
        answer:
          "Yes. Medical gas copper tubes made to EN 13348 are supplied direct from the factory for hospital and MGPS projects, with batch mill test certificates. Mention your documentation needs when you enquire.",
      },
      {
        id: "mh-faq-5",
        question: "Can I buy insulation, brazing rods and other HVAC materials along with copper tubes?",
        answer:
          "Yes. Alongside Parasmani copper, Madhukar Impex stocks K-Flex insulation tubes and sheets, insulation adhesive and tape, brazing rods, RR Kabel cables and Prince PVC drain pipes and fittings, so an HVAC site can be supplied in one order.",
      },
      {
        id: "mh-faq-6",
        question: "Do you deliver to Goa?",
        answer:
          "Yes. Goa is supplied from dealer stock through Madhukar Impex, or direct from the factory for project quantities of 300 kg and above.",
      },
    ],
    ctaTitle: "Need copper tubes in Maharashtra or Goa?",
    ctaText: "Send your sizes and quantity. We will quote from stock or from the factory.",
    whatsapp: "Hi Parasmani, I need copper tubes in Maharashtra / Goa.",
    schema: {
      name: "Copper tube, coil and fittings supply in Maharashtra and Goa",
      description:
        "Parasmani seamless copper tubes, pancake coils and copper fittings supplied across Maharashtra and Goa, from ready stock with dealer Madhukar Impex in Mumbai or direct from the Umbergaon factory with dispatch in 7 to 10 days (minimum order 300 kg).",
      dealer: {
        channel: "Ready stock through dealer Madhukar Impex",
        name: "Madhukar Impex",
        streetAddress: "26, Blue Rose Industrial Estate, Western Express Highway, Borivali East",
        addressLocality: "Mumbai",
        addressRegion: "Maharashtra",
        postalCode: "400066",
      },
    },
  },

  {
    path: "/copper-tubes-gujarat-rajasthan-mp",
    menuLabel: "Gujarat, Rajasthan & MP",
    image: "gujarat",
    eyebrow: "Gujarat, Rajasthan & MP",
    h1: "Copper Tubes, Coils and Fittings in Gujarat, Rajasthan and Madhya Pradesh",
    intro:
      "Our factory is at GIDC Umbergaon in Gujarat. Projects, OEMs and contractors across Gujarat, Rajasthan and Madhya Pradesh order direct from the plant, with dispatch in 7 to 10 days.",
    glance: [
      MANUFACTURER,
      PRODUCTS,
      DIRECT_ONLY,
      DISPATCH,
      MEDICAL,
      ["Coverage", "Gujarat, Rajasthan, Madhya Pradesh, Daman and Dadra & Nagar Haveli. We deliver across India."],
    ],
    buyTitle: "Buy direct from the manufacturer",
    buyIntro:
      "Gujarat is our home state. Orders across the west and central belt are made and dispatched from our own plant, with no middle layer.",
    routes: [DIRECT_ROUTE, HOW_TO_ORDER_ROUTE],
    productsTitle: "Made in Gujarat. Supplied across the region.",
    citiesIntro:
      "Copper for HVAC and refrigeration, pharma and chemical plants, hospitals and plumbing across Gujarat, Rajasthan and Madhya Pradesh.",
    states: ["Gujarat", "Rajasthan", "Madhya Pradesh", "Dadra and Nagar Haveli and Daman and Diu"],
    cityGroups: [
      { name: "South Gujarat", state: "Gujarat", cities: ["Umbergaon", "Vapi", "Valsad", "Surat", "Bharuch", "Dahej", "Ankleshwar"] },
      { name: "Central Gujarat", state: "Gujarat", cities: ["Vadodara", "Anand", "Halol", "Godhra"] },
      { name: "Ahmedabad and North Gujarat", state: "Gujarat", cities: ["Ahmedabad", "Gandhinagar", "Sanand", "Mehsana", "Kalol"] },
      { name: "Saurashtra and Kutch", state: "Gujarat", cities: ["Rajkot", "Jamnagar", "Bhavnagar", "Morbi", "Gandhidham", "Bhuj", "Mundra"] },
      { name: "Daman and Dadra & Nagar Haveli", state: "Dadra and Nagar Haveli and Daman and Diu", cities: ["Daman", "Silvassa"] },
      { name: "Rajasthan", state: "Rajasthan", cities: ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer", "Bhiwadi", "Neemrana"] },
      { name: "Madhya Pradesh", state: "Madhya Pradesh", cities: ["Indore", "Pithampur", "Bhopal", "Jabalpur", "Gwalior", "Ujjain"] },
    ],
    projects: [
      { name: "General Administration Department, New Sachivalaya", city: "Gandhinagar", group: "Ahmedabad and North Gujarat" },
      { name: "Adani", city: "Kutch", group: "Saurashtra and Kutch" },
      { name: "Azim Premji University", city: "Bhopal", group: "Madhya Pradesh" },
    ],
    faqs: [
      {
        id: "gj-faq-1",
        question: "Where is Parasmani's copper tube factory?",
        answer:
          "Our plant is at 5/2, GIDC, Umbergaon, Valsad, Gujarat 396171. Seamless straight copper tubes, pancake coils and copper fittings for the whole region are made and dispatched from here.",
      },
      {
        id: "gj-faq-2",
        question: "Do you deliver to Rajasthan and Madhya Pradesh?",
        answer:
          "Yes. Orders for Rajasthan and Madhya Pradesh, including Jaipur, Jodhpur, Udaipur, Indore, Pithampur and Bhopal, are dispatched direct from Umbergaon. We confirm transit time to your site with the quote.",
      },
      faqLeadTime("gj-faq-3", "Gujarat, Rajasthan and MP"),
      faqMinimum("gj-faq-4"),
      faqMedical("gj-faq-5", "Gujarat, Rajasthan and MP"),
      {
        id: "gj-faq-6",
        question: "Do you supply Daman and Silvassa?",
        answer:
          "Yes. Daman and Silvassa are close to our Umbergaon plant and are supplied direct from the factory.",
      },
    ],
    ctaTitle: "Need copper tubes in Gujarat, Rajasthan or MP?",
    ctaText: "Send your sizes and quantity. We will quote direct from the factory.",
    whatsapp: "Hi Parasmani, I need copper tubes in Gujarat / Rajasthan / MP.",
    schema: {
      name: "Copper tube, coil and fittings supply in Gujarat, Rajasthan and Madhya Pradesh",
      description:
        "Parasmani seamless copper tubes, pancake coils and copper fittings made in Umbergaon, Gujarat and supplied direct across Gujarat, Rajasthan, Madhya Pradesh, Daman and Dadra & Nagar Haveli, with dispatch in 7 to 10 days (minimum order 300 kg).",
    },
  },

  {
    path: "/copper-tubes-north-india",
    menuLabel: "North India",
    image: "north",
    eyebrow: "North India",
    h1: "Copper Tubes, Coils and Fittings in North India",
    intro:
      "Parasmani seamless copper tubes, pancake coils and fittings go direct from our Umbergaon factory to projects, OEMs and contractors across Delhi NCR, Uttar Pradesh, Haryana, Punjab and the hill states. Dispatch in 7 to 10 days.",
    glance: [
      MANUFACTURER,
      PRODUCTS,
      DIRECT_ONLY,
      DISPATCH,
      MEDICAL,
      ["Coverage", "Delhi NCR, Uttar Pradesh, Haryana, Punjab, Chandigarh, Uttarakhand, Himachal Pradesh, Jammu & Kashmir and Ladakh. We deliver across India."],
    ],
    buyTitle: "Buy direct from the manufacturer",
    buyIntro:
      "North India is supplied direct from our plant, so you deal with the people who make the tube.",
    routes: [DIRECT_ROUTE, HOW_TO_ORDER_ROUTE],
    productsTitle: "Made in Umbergaon. Delivered across North India.",
    citiesIntro:
      "Copper for commercial HVAC in Delhi NCR, cold storage and refrigeration across Punjab and Uttar Pradesh, hospitals and plumbing across the region.",
    states: ["Delhi", "Uttar Pradesh", "Haryana", "Punjab", "Chandigarh", "Uttarakhand", "Himachal Pradesh", "Jammu and Kashmir", "Ladakh"],
    cityGroups: [
      { name: "Delhi NCR", cities: ["Delhi", "Gurugram", "Manesar", "Noida", "Greater Noida", "Faridabad", "Ghaziabad"] },
      { name: "Uttar Pradesh", state: "Uttar Pradesh", cities: ["Lucknow", "Kanpur", "Agra", "Varanasi", "Prayagraj", "Meerut"] },
      { name: "Haryana", state: "Haryana", cities: ["Panipat", "Sonipat", "Karnal", "Ambala", "Bawal", "Bahadurgarh"] },
      { name: "Punjab and Chandigarh", cities: ["Chandigarh", "Mohali", "Ludhiana", "Jalandhar", "Amritsar", "Patiala"] },
      { name: "Uttarakhand and Himachal", cities: ["Dehradun", "Haridwar", "Rudrapur", "Baddi", "Shimla"] },
      { name: "Jammu, Kashmir and Ladakh", cities: ["Jammu", "Srinagar", "Leh"] },
    ],
    projects: [
      { name: "Web Werks", city: "Noida", group: "Delhi NCR" },
    ],
    faqs: [
      {
        id: "nr-faq-1",
        question: "Do you supply copper tubes in Delhi NCR?",
        answer:
          "Yes. Delhi, Gurugram, Noida, Greater Noida, Faridabad and Ghaziabad are supplied direct from our Umbergaon factory, for HVAC, refrigeration, medical gas and plumbing projects.",
      },
      faqLeadTime("nr-faq-2", "North India"),
      faqMinimum("nr-faq-3"),
      faqMedical("nr-faq-4", "North India"),
      {
        id: "nr-faq-5",
        question: "Which states in North India do you cover?",
        answer:
          "Delhi NCR, Uttar Pradesh, Haryana, Punjab, Chandigarh, Uttarakhand, Himachal Pradesh, Jammu & Kashmir and Ladakh, all direct from the factory.",
      },
    ],
    ctaTitle: "Need copper tubes in North India?",
    ctaText: "Send your sizes and quantity. We will quote direct from the factory.",
    whatsapp: "Hi Parasmani, I need copper tubes in North India.",
    schema: {
      name: "Copper tube, coil and fittings supply in North India",
      description:
        "Parasmani seamless copper tubes, pancake coils and copper fittings supplied direct from the Umbergaon factory across Delhi NCR, Uttar Pradesh, Haryana, Punjab, Chandigarh, Uttarakhand, Himachal Pradesh, Jammu & Kashmir and Ladakh, with dispatch in 7 to 10 days (minimum order 300 kg).",
    },
  },

  {
    path: "/copper-tubes-east-central-india",
    menuLabel: "East & Central India",
    image: "east",
    eyebrow: "East & Central India",
    h1: "Copper Tubes, Coils and Fittings in East and Central India",
    intro:
      "Parasmani seamless copper tubes, pancake coils and fittings go direct from our Umbergaon factory to projects, plants and contractors across West Bengal, Odisha, Jharkhand, Chhattisgarh and Bihar. Dispatch in 7 to 10 days.",
    glance: [
      MANUFACTURER,
      PRODUCTS,
      DIRECT_ONLY,
      DISPATCH,
      MEDICAL,
      ["Coverage", "West Bengal, Odisha, Jharkhand, Chhattisgarh, Bihar and the Andaman & Nicobar Islands. We deliver across India."],
    ],
    buyTitle: "Buy direct from the manufacturer",
    buyIntro:
      "East and Central India are supplied direct from our plant, so you deal with the people who make the tube.",
    routes: [DIRECT_ROUTE, HOW_TO_ORDER_ROUTE],
    productsTitle: "Made in Umbergaon. Delivered across East and Central India.",
    citiesIntro:
      "Copper for steel, power and process plants across Jharkhand, Odisha and Chhattisgarh, and for HVAC, hospitals and plumbing in Kolkata, Patna and beyond.",
    states: ["West Bengal", "Odisha", "Jharkhand", "Chhattisgarh", "Bihar", "Andaman and Nicobar Islands"],
    cityGroups: [
      { name: "West Bengal", state: "West Bengal", cities: ["Kolkata", "Howrah", "Durgapur", "Asansol", "Siliguri", "Haldia"] },
      { name: "Odisha", state: "Odisha", cities: ["Bhubaneswar", "Cuttack", "Rourkela", "Sambalpur", "Angul"] },
      { name: "Jharkhand", state: "Jharkhand", cities: ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro"] },
      { name: "Chhattisgarh", state: "Chhattisgarh", cities: ["Raipur", "Bhilai", "Durg", "Bilaspur", "Korba"] },
      { name: "Bihar", state: "Bihar", cities: ["Patna", "Gaya", "Muzaffarpur", "Bhagalpur"] },
      { name: "Andaman & Nicobar Islands", state: "Andaman and Nicobar Islands", cities: ["Sri Vijaya Puram (Port Blair)"] },
    ],
    projects: [],
    faqs: [
      {
        id: "ec-faq-1",
        question: "Do you supply copper tubes in Kolkata?",
        answer:
          "Yes. Kolkata, Howrah and the rest of West Bengal are supplied direct from our Umbergaon factory, for HVAC, refrigeration, medical gas and plumbing projects.",
      },
      {
        id: "ec-faq-2",
        question: "Do you supply industrial plants in Jharkhand, Odisha and Chhattisgarh?",
        answer:
          "Yes. We supply copper tubes and coils for industrial and process applications direct from the factory to sites across Jamshedpur, Rourkela, Bhilai, Raipur, Korba and the wider region.",
      },
      faqLeadTime("ec-faq-3", "East and Central India"),
      faqMinimum("ec-faq-4"),
      faqMedical("ec-faq-5", "East and Central India"),
    ],
    ctaTitle: "Need copper tubes in East or Central India?",
    ctaText: "Send your sizes and quantity. We will quote direct from the factory.",
    whatsapp: "Hi Parasmani, I need copper tubes in East / Central India.",
    schema: {
      name: "Copper tube, coil and fittings supply in East and Central India",
      description:
        "Parasmani seamless copper tubes, pancake coils and copper fittings supplied direct from the Umbergaon factory across West Bengal, Odisha, Jharkhand, Chhattisgarh, Bihar and the Andaman & Nicobar Islands, with dispatch in 7 to 10 days (minimum order 300 kg).",
    },
  },

  {
    path: "/copper-tubes-north-east-india",
    menuLabel: "North East India",
    image: "northeast",
    eyebrow: "North East India",
    h1: "Copper Tubes, Coils and Fittings in North East India",
    intro:
      "Parasmani seamless copper tubes, pancake coils and fittings go direct from our Umbergaon factory to projects, hospitals and contractors across Assam, Meghalaya, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura and Sikkim. Dispatch in 7 to 10 days.",
    glance: [
      MANUFACTURER,
      PRODUCTS,
      DIRECT_ONLY,
      DISPATCH,
      MEDICAL,
      ["Coverage", "Assam, Meghalaya, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura and Sikkim. We deliver across India."],
    ],
    buyTitle: "Buy direct from the manufacturer",
    buyIntro:
      "North East India is supplied direct from our plant, so you deal with the people who make the tube.",
    routes: [DIRECT_ROUTE, HOW_TO_ORDER_ROUTE],
    productsTitle: "Made in Umbergaon. Delivered across the North East.",
    citiesIntro:
      "Copper for HVAC in Guwahati and the state capitals, for hospitals and medical gas lines, and for refrigeration and plumbing across all eight North Eastern states.",
    states: ["Assam", "Meghalaya", "Arunachal Pradesh", "Nagaland", "Manipur", "Mizoram", "Tripura", "Sikkim"],
    cityGroups: [
      { name: "Assam", state: "Assam", cities: ["Guwahati", "Dibrugarh", "Silchar", "Jorhat", "Tezpur", "Nagaon"] },
      { name: "Meghalaya", state: "Meghalaya", cities: ["Shillong", "Byrnihat", "Tura"] },
      { name: "Arunachal Pradesh", state: "Arunachal Pradesh", cities: ["Itanagar", "Naharlagun", "Pasighat"] },
      { name: "Nagaland", state: "Nagaland", cities: ["Dimapur", "Kohima"] },
      { name: "Manipur, Mizoram and Tripura", cities: ["Imphal", "Aizawl", "Agartala"] },
      { name: "Sikkim", state: "Sikkim", cities: ["Gangtok", "Namchi"] },
    ],
    projects: [],
    faqs: [
      {
        id: "ne-faq-1",
        question: "Do you supply copper tubes in Guwahati and Assam?",
        answer:
          "Yes. Guwahati and the rest of Assam are supplied direct from our Umbergaon factory, for HVAC, refrigeration, medical gas and plumbing projects.",
      },
      faqLeadTime("ne-faq-2", "North East India"),
      faqMinimum("ne-faq-3"),
      faqMedical("ne-faq-4", "North East India"),
      {
        id: "ne-faq-5",
        question: "Do you deliver to all eight North Eastern states?",
        answer:
          "Yes. Assam, Meghalaya, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura and Sikkim are all supplied direct from the factory. Transit time to your site is confirmed with the quote.",
      },
    ],
    ctaTitle: "Need copper tubes in North East India?",
    ctaText: "Send your sizes and quantity. We will quote direct from the factory.",
    whatsapp: "Hi Parasmani, I need copper tubes in North East India.",
    schema: {
      name: "Copper tube, coil and fittings supply in North East India",
      description:
        "Parasmani seamless copper tubes, pancake coils and copper fittings supplied direct from the Umbergaon factory across Assam, Meghalaya, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura and Sikkim, with dispatch in 7 to 10 days (minimum order 300 kg).",
    },
  },

  {
    path: "/copper-tubes-south-india",
    menuLabel: "South India",
    image: "south",
    eyebrow: "South India",
    h1: "Copper Tubes, Coils and Fittings in South India",
    intro:
      "Parasmani seamless copper tubes, pancake coils and fittings go direct from our Umbergaon factory to projects, OEMs and contractors across Karnataka, Tamil Nadu, Telangana, Andhra Pradesh and Kerala. Dispatch in 7 to 10 days.",
    glance: [
      MANUFACTURER,
      PRODUCTS,
      DIRECT_ONLY,
      DISPATCH,
      MEDICAL,
      ["Coverage", "Karnataka, Tamil Nadu, Telangana, Andhra Pradesh, Kerala, Puducherry and Lakshadweep. We deliver across India."],
    ],
    buyTitle: "Buy direct from the manufacturer",
    buyIntro:
      "South India is supplied direct from our plant, so you deal with the people who make the tube.",
    routes: [DIRECT_ROUTE, HOW_TO_ORDER_ROUTE],
    productsTitle: "Made in Umbergaon. Delivered across South India.",
    citiesIntro:
      "Copper for HVAC in offices, IT parks and data centres in Bengaluru, Hyderabad and Chennai, for hospitals, and for refrigeration and plumbing across the south.",
    states: ["Karnataka", "Tamil Nadu", "Telangana", "Andhra Pradesh", "Kerala", "Puducherry", "Lakshadweep"],
    cityGroups: [
      { name: "Karnataka", state: "Karnataka", cities: ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi-Dharwad", "Belagavi"] },
      { name: "Tamil Nadu", state: "Tamil Nadu", cities: ["Chennai", "Sriperumbudur", "Hosur", "Coimbatore", "Madurai", "Tiruchirappalli"] },
      { name: "Telangana", state: "Telangana", cities: ["Hyderabad", "Secunderabad", "Warangal"] },
      { name: "Andhra Pradesh", state: "Andhra Pradesh", cities: ["Visakhapatnam", "Vijayawada", "Tirupati", "Sri City", "Nellore"] },
      { name: "Kerala", state: "Kerala", cities: ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur"] },
      { name: "Puducherry and Lakshadweep", cities: ["Puducherry", "Kavaratti"] },
    ],
    projects: [
      { name: "Foxconn Elephant Project", city: "Bengaluru", group: "Karnataka" },
      { name: "Sify City", city: "Bengaluru", group: "Karnataka" },
      { name: "Flipkart", city: "Hyderabad", group: "Telangana" },
      { name: "Sify", city: "Hyderabad", group: "Telangana" },
      { name: "Nokia Solutions and Networks", city: "Chennai", group: "Tamil Nadu" },
      { name: "Mahatma Gandhi University", city: "Kochi", group: "Kerala" },
    ],
    faqs: [
      {
        id: "st-faq-1",
        question: "Do you supply copper tubes in Bengaluru, Chennai and Hyderabad?",
        answer:
          "Yes. Bengaluru, Chennai, Hyderabad and the rest of South India are supplied direct from our Umbergaon factory, for HVAC, refrigeration, medical gas and plumbing projects.",
      },
      faqLeadTime("st-faq-2", "South India"),
      faqMinimum("st-faq-3"),
      faqMedical("st-faq-4", "South India"),
      {
        id: "st-faq-5",
        question: "Which states in South India do you cover?",
        answer:
          "Karnataka, Tamil Nadu, Telangana, Andhra Pradesh, Kerala, Puducherry and Lakshadweep, all direct from the factory.",
      },
    ],
    ctaTitle: "Need copper tubes in South India?",
    ctaText: "Send your sizes and quantity. We will quote direct from the factory.",
    whatsapp: "Hi Parasmani, I need copper tubes in South India.",
    schema: {
      name: "Copper tube, coil and fittings supply in South India",
      description:
        "Parasmani seamless copper tubes, pancake coils and copper fittings supplied direct from the Umbergaon factory across Karnataka, Tamil Nadu, Telangana, Andhra Pradesh, Kerala, Puducherry and Lakshadweep, with dispatch in 7 to 10 days (minimum order 300 kg).",
    },
  },
  {
    /* Export. The owner has not shipped an export order yet but gets regular
       enquiries from abroad, so this page says "we quote" and "enquiries
       welcome", never "we export to". No port, Incoterm, payment term or
       transit time is promised: all are confirmed with the quote. Standards
       are only those on the product pages' compliance strips. */
    path: "/copper-tubes-export",
    menuLabel: "Export",
    image: "export",
    placeType: "Country",
    eyebrow: "Export",
    h1: "Copper Tubes, Coils and Fittings for Export from India",
    intro:
      "Parasmani makes seamless copper tubes, pancake coils and fittings at our factory in Umbergaon, Gujarat. We receive regular enquiries from abroad and quote export orders direct from the plant, made to ASTM, EN or JIS standards.",
    glance: [
      MANUFACTURER,
      PRODUCTS,
      ["Standards", "ASTM B280, ASTM B68, ASTM B819, EN 1057, EN 12735, EN 13348, JIS H 3300"],
      ["Quality", "ISO 9001, ISO 14001 and ISO 45001 certified plant, mill test certificate with every batch"],
      ["Factory", "GIDC Umbergaon, Gujarat, India, close to Nhava Sheva (JNPT) and Hazira ports"],
      ["Export enquiries", "Middle East, Africa, UK and Europe, North America and Asia"],
    ],
    buyTitle: "How export orders work",
    buyIntro:
      "Every export enquiry is handled by our own sales team in India. Tell us what you need and where it is going, and we come back with a quote.",
    routes: [
      {
        eyebrow: "Made to your standard",
        title: "Specification and documents",
        points: [
          "Tubes to ASTM B280, EN 1057, EN 12735 and JIS H 3300",
          "Medical gas tubes to EN 13348",
          "Mill test certificate with every batch",
          "ISO 9001, ISO 14001 and ISO 45001 certified plant",
        ],
      },
      {
        eyebrow: "How to order",
        title: "Send us your enquiry",
        points: [
          "Share sizes, quantity, standard and destination port",
          "We quote direct from the Umbergaon factory",
          "Port, shipping terms and transit time are confirmed with the quote",
          "Mention any third-party inspection or extra documents you need",
        ],
      },
    ],
    productsTitle: "Made in India. Made to your standard.",
    placesEyebrow: "Export markets",
    placesTitle: "Where our export enquiries come from",
    citiesIntro:
      "We receive regular enquiries from buyers in these markets. Tubes are made to the standard your market or project specifies.",
    noteLabel: "Standards we make to",
    states: [],
    cityGroups: [
      { name: "GCC and Middle East", cities: ["United Arab Emirates", "Saudi Arabia", "Qatar", "Oman", "Kuwait", "Bahrain", "Jordan", "Iraq"], note: "ASTM B280, EN 1057, EN 13348" },
      { name: "Africa", cities: ["Kenya", "Tanzania", "Uganda", "Nigeria", "Ghana", "South Africa", "Egypt", "Ethiopia"], note: "EN 1057, ASTM B280" },
      { name: "UK and Europe", cities: ["United Kingdom", "Ireland", "Germany", "Netherlands", "Italy"], note: "EN 1057, EN 12735, EN 13348" },
      { name: "North America", cities: ["United States", "Canada", "Mexico"], note: "ASTM B280, ASTM B68, ASTM B819" },
      { name: "South Asia", cities: ["Sri Lanka", "Bangladesh", "Nepal", "Bhutan", "Maldives"], note: "ASTM B280, JIS H 3300" },
      { name: "Southeast Asia", cities: ["Singapore", "Malaysia", "Vietnam", "Thailand", "Indonesia"], note: "JIS H 3300, ASTM B280" },
    ],
    banner: {
      title: "Worldwide enquiries",
      text: "These are the markets we hear from most. If your country is not listed, send your enquiry anyway and we will quote.",
      button: "Send your export enquiry",
    },
    projects: [],
    faqs: [
      {
        id: "ex-faq-1",
        question: "Do you supply copper tubes for export from India?",
        answer:
          "Yes. We quote export orders direct from our factory in Umbergaon, Gujarat. Send your sizes, quantity, standard and destination port, and our sales team will come back with a quote.",
      },
      {
        id: "ex-faq-2",
        question: "Which standards can your copper tubes be made to?",
        answer:
          "Straight tubes are made to ASTM B280, ASTM B68, ASTM B819, EN 1057, EN 12735, EN 13348, JIS H 3300 and IS 10773. Tell us the standard your project specifies when you enquire.",
      },
      {
        id: "ex-faq-3",
        question: "Which port do you ship from?",
        answer:
          "Our factory is at GIDC Umbergaon in Gujarat, close to Nhava Sheva (JNPT) and Hazira. The port of loading and shipping terms are confirmed with your quote.",
      },
      {
        id: "ex-faq-4",
        question: "What documents come with an export order?",
        answer:
          "Every batch comes with a mill test certificate, and the plant is certified to ISO 9001 (quality), ISO 14001 (environment) and ISO 45001 (health and safety). If your buyer or project needs other documents or third-party inspection, mention it in your enquiry.",
      },
      {
        id: "ex-faq-5",
        question: "How long does an export order take?",
        answer:
          "It depends on sizes, quantity and packing. We confirm the production time and the sea transit time to your port with the quote.",
      },
      {
        id: "ex-faq-6",
        question: "Do you supply medical gas copper tubes for export?",
        answer:
          "Yes. Medical gas copper tubes are made to EN 13348 with batch mill test certificates. Mention your documentation needs when you enquire.",
      },
    ],
    ctaTitle: "Have an export enquiry?",
    ctaText: "Send your sizes, quantity, standard and destination port. Our team in India will quote.",
    whatsapp: "Hi Parasmani, I have an export enquiry for copper tubes.",
    schema: {
      name: "Copper tube, coil and fittings supply for export from India",
      description:
        "Parasmani seamless copper tubes, pancake coils and copper fittings made at the Umbergaon factory in Gujarat, India, quoted for export to the Middle East, Africa, Europe, North America and Asia, to ASTM, EN and JIS standards.",
      channel: "Direct from the Umbergaon factory, India: export quotes on enquiry",
    },
  },
];

export const REGION_BY_PATH = Object.fromEntries(REGION_PAGES.map((r) => [r.path, r]));
