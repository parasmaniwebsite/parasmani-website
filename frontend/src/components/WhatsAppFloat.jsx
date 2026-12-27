import { FaWhatsapp } from "react-icons/fa";

/**
 * Single source of truth for the sales WhatsApp link. The Contact page's
 * "Whatsapp Us" button imports this too, so the number and the prefilled
 * message can't drift apart between the two entry points.
 */
export const WHATSAPP_URL =
  "https://wa.me/919819134044?text=Hi%20Parasmani%20Tubes!%20I%20need%20more%20information%20about%20your%20products.";

/**
 * Persistent WhatsApp button, bottom-right on every public page.
 * Mounted in App.jsx alongside Navbar/Footer and hidden on /admin for the
 * same reason they are — it's public site chrome, not part of the CMS.
 *
 * z-50 keeps it above page content but below the enquiry modal (z-100), so
 * it doesn't float over an open dialog.
 */
const WhatsAppFloat = () => {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Parasmani on WhatsApp"
      className="group fixed bottom-5 right-5 z-50 flex items-center rounded-full sm:bottom-6 sm:right-6"
    >
      {/* Says what it is when pointed at; phones have no pointer and stay clear. */}
      <span
        aria-hidden="true"
        className="b2 pointer-events-none absolute right-full mr-3 hidden translate-x-2 whitespace-nowrap rounded-full border border-[#14204A]/15 bg-white px-4 py-2.5 text-[14px] text-[#14204A] opacity-0 shadow-[0_4px_14px_rgba(20,32,74,0.12)] transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 lg:block"
      >
        Chat with us
      </span>
      <span className="flex h-[56px] w-[56px] items-center justify-center rounded-full text-white wa-glow group-active:scale-95 sm:h-[60px] sm:w-[60px]">
        <FaWhatsapp className="h-[32px] w-[32px] sm:h-[34px] sm:w-[34px]" />
      </span>
    </a>
  );
};

export default WhatsAppFloat;
