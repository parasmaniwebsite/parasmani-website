/**
 * The blog list as the post cards need it (title, label, image, category,
 * date, slug), without each post's full text.
 *
 * scripts/prerender.js embeds this in the homepage and in every post page, so
 * the "Insights and News" cards are real links in the HTML Google first reads.
 * Before, those cards were only fetched in the browser, and the only page that
 * linked to the posts was /blogs.
 */
export const slimBlogList = (blogs) =>
  (blogs || [])
    .filter((b) => b && b.slug)
    .map((b) => ({
      _id: b._id,
      slug: b.slug,
      title: b.title,
      description: b.description,
      image: b.image,
      createdAt: b.createdAt,
      category: typeof b.category === "object" && b.category ? { name: b.category.name } : b.category,
    }));
