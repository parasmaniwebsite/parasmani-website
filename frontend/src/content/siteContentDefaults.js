// Built-in text and images for the admin-editable sections. The admin panel
// stores only overrides; anything not overridden shows what is here.
// Item order and count are fixed: the backend whitelist in
// backend/src/controllers/siteContentController.js must match.
import packagingSct_packagingBigImg1 from "../assets/products/sct/packagingBigImg.webp";
import packagingSct_packagingBigImg2 from "../assets/products/sct/packagingBigImg2.webp";
import packagingSct_packagingBigImg3 from "../assets/products/sct/packagingBigImg3.webp";
import packagingSct_packagingBigImg4 from "../assets/products/sct/packagingBigImg4.webp";
import packagingSct_packaginImg1 from "../assets/products/pancake/packagingImg1.svg";
import packagingSct_packaginImg2 from "../assets/products/pancake/packagingImg2.svg";
import packagingSct_packaginImg3 from "../assets/products/pancake/packagingImg3.svg";
import packagingSct_packaginImg4 from "../assets/products/pancake/packagingImg4.svg";
import packagingPancake_packagingBigImg1 from "../assets/products/pancake/packagingBigImg1.webp";
import packagingPancake_packagingBigImg2 from "../assets/products/pancake/packagingBigImg2.webp";
import packagingPancake_packagingBigImg3 from "../assets/products/pancake/packagingBigImg3.webp";
import packagingPancake_packagingBigImg4 from "../assets/products/pancake/packagingBigImg4.webp";
import packagingPancake_packagingImg1 from "../assets/products/pancake/packagingImg1.svg";
import packagingPancake_packagingImg2 from "../assets/products/pancake/packagingImg2.svg";
import packagingPancake_packagingImg3 from "../assets/products/pancake/packagingImg3.svg";
import packagingPancake_packagingImg4 from "../assets/products/pancake/packagingImg4.svg";
import packagingFittings_packagingBigImg1 from "../assets/products/copperFitting/packagingBigImg1.webp";
import packagingFittings_packagingBigImg2 from "../assets/products/copperFitting/packagingBigImg2.webp";
import packagingFittings_packagingBigImg3 from "../assets/products/copperFitting/packagingBigImg3.webp";
import packagingFittings_packagingImg1 from "../assets/products/copperFitting/packagingImg1.svg";
import packagingFittings_packagingImg2 from "../assets/products/copperFitting/packagingImg2.svg";
import packagingFittings_packagingImg3 from "../assets/products/copperFitting/packagingImg3.svg";
import certificates_isoCertificate1 from "../assets/certifications/isoCertificate1.webp";
import certificates_isoCertificate2 from "../assets/certifications/isoCertificate2.webp";

const SITE_CONTENT_DEFAULTS = {
  "packaging-sct": [
      {
          label: "Plastic End Caps",
          desc: "Both ends sealed to prevent contamination and moisture ingress during transit and storage.",
          icon: packagingSct_packaginImg1,
          bigImage: packagingSct_packagingBigImg1,
      },
      {
          label: "Dual Hologram Authentication",
          desc: "Each pipe carries two holograms for brand authentication — eliminating counterfeit risk on site.",
          icon: packagingSct_packaginImg2,
          bigImage: packagingSct_packagingBigImg2,
      },
      {
          label: "Four-Layer Protective Wrap",
          desc: "Inner polythene wrap → protective cardboard layer → thick white plastic covering → outer polythene wrap. Surface arrives exactly as it left the factory.",
          icon: packagingSct_packaginImg3,
          bigImage: packagingSct_packagingBigImg3,
      },
      {
          label: "Full Traceability Label",
          desc: "Every bundle labelled with brand name, size, batch number, and complete pipe specifications — matching the ink stamp on every length.",
          icon: packagingSct_packaginImg4,
          bigImage: packagingSct_packagingBigImg4,
      },
  ],
  "packaging-pancake": [
      {
          label: "Plastic End Caps",
          desc: "Both ends sealed to prevent contamination and moisture ingress during transit and storage.",
          icon: packagingPancake_packagingImg1,
          bigImage: packagingPancake_packagingBigImg1,
      },
      {
          label: "Dual Hologram Authentication",
          desc: "Each coil carries two holograms and is clearly marked with brand name, size  and batch number for full on-site verfication",
          icon: packagingPancake_packagingImg2,
          bigImage: packagingPancake_packagingBigImg2,
      },
      {
          label: "Four-Layer Protective Wrap",
          desc: "Heavy-duty localized polymer skin bundling safeguards standard shipments against deep surface friction and abrasion scratches.",
          icon: packagingPancake_packagingImg3,
          bigImage: packagingPancake_packagingBigImg3,
      },
      {
          label: "Full Traceability Label",
          desc: "Laser-printed micro-identifiers containing unique mill metrics tracking metallurgical formulation history timelines.",
          icon: packagingPancake_packagingImg4,
          bigImage: packagingPancake_packagingBigImg4,
      },
  ],
  "packaging-fittings": [
    {
      label: "Individually Bagged",
      desc: "Each fitting type is sealed in its own plastic bag — keeping the surface clean and oxide-free from factory to installation, ready to braze straight from the pack.",
      icon: packagingFittings_packagingImg1,
      bigImage: packagingFittings_packagingBigImg1,
    },
    {
      label: "Specification Label on Every Pack",
      desc: "Each plastic bag carries a printed label with fitting type, size, alloy grade, and applicable standard — so every piece is identified before it reaches the joint.",
      icon: packagingFittings_packagingImg2,
      bigImage: packagingFittings_packagingBigImg2,
    },
    {
      label: "Corrugated Box Packing",
      desc: "Individually packed fittings are grouped by size and type into labelled corrugated boxes — easy to sort, count, and store on site with no mix-ups.",
      icon: packagingFittings_packagingImg3,
      bigImage: packagingFittings_packagingBigImg3,
    },
  ],
  "certificates": [
    // Slots 1 and 2 are two separate certificates for the same standard, one
    // under each accreditation body (their numbers end in NB and UK).
    {
      id: 1,
      type: "ISO Certificate",
      title: "ISO 9001:2015 (NABCB accredited)",
      issuer: "Certificate of Registration",
      imgUrl: certificates_isoCertificate1,
      isAvailable: true,
    },
    {
      id: 2,
      type: "ISO Certificate",
      title: "ISO 9001:2015 (UKAS accredited)",
      issuer: "Certificate of Registration",
      imgUrl: certificates_isoCertificate2,
      isAvailable: true,
    },
    // Slots 3 and 4 match what admin has uploaded (Admin → Site Content), so
    // the prerendered page and the no-API fallback show them too. Images are
    // the admin uploads on ImageKit. (Slot 3 was the BIS letter, in the old
    // company's name; the licence is its own card below the grid instead.)
    {
      id: 3,
      type: "ISO Certificate",
      title: "ISO 45001:2018",
      issuer: "Certificate of Registration",
      imgUrl:
        "https://ik.imagekit.io/parasmani/site-content/1796756667399-ISO-45001-2018_PGX8FLAWx.webp",
      isAvailable: true,
    },
    {
      id: 4,
      type: "ISO Certificate",
      title: "ISO 14001:2015",
      issuer: "Certificate of Registration",
      imgUrl:
        "https://ik.imagekit.io/parasmani/site-content/1796756684072-ISO-14001-2015_zpnPuagUR.webp",
      isAvailable: true,
    },
    // Empty slots: hidden on the page until the admin adds an image and ticks
    // "Show". Keep them, the count must match the backend.
    { id: 5, type: "Certification", title: "Coming Soon", isAvailable: false },
    { id: 6, type: "Certification", title: "Coming Soon", isAvailable: false },
  ],
};

export default SITE_CONTENT_DEFAULTS;
