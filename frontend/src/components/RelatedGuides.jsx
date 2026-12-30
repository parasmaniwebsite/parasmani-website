import { GoArrowRight } from "react-icons/go";
import { Link } from "react-router-dom";
import { RELATED_GUIDES } from "../content/relatedGuides";

/**
 * Three blog posts that fit the page they sit on. `page` is a key of
 * RELATED_GUIDES. No pictures and no fetching on purpose: see
 * content/relatedGuides.js.
 */
const RelatedGuides = ({ page }) => (
  <section aria-labelledby="related-guides" className="w-full bg-white py-12 md:py-16">
    <div className="mx-auto max-w-[1140px] px-6 md:px-12">
      <h2 id="related-guides" className="h2 mb-8 text-center tracking-tight text-[#272727]">
        Helpful Guides
      </h2>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        {RELATED_GUIDES[page].map((guide) => (
          <li key={guide.slug}>
            <Link
              to={`/blog/${guide.slug}`}
              className="group flex h-full items-center justify-between gap-5 rounded-[24px] border border-[#EFE2D5] bg-[#FDFAF6] p-6 transition-colors duration-300 hover:border-[#C68344] md:flex-col md:items-start"
            >
              <span>
                <span className="mb-2 block font-albert text-[13px] font-medium text-[#666666]">{guide.label}</span>
                <span className="block font-albert text-[17px] leading-snug text-[#272727]">{guide.title}</span>
              </span>
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#141C3A]/20 text-[#141C3A] transition-colors duration-300 group-hover:bg-[#141C3A] group-hover:text-white"
              >
                <GoArrowRight size={20} className="transition-transform duration-300 group-hover:-rotate-45" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default RelatedGuides;
