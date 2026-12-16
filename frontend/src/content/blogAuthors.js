/**
 * Blog post authors. Both directors wrote the posts, so each post is shown
 * under one of them, picked from the post's slug. The pick is stable: the same
 * post always shows the same author, on the page and in its schema, which is
 * what Google expects of a byline.
 *
 * To credit a post to someone specific later, map its slug in OVERRIDES.
 */

export const BLOG_AUTHORS = [
  { name: "Preet Adani", jobTitle: "Director" },
  { name: "Dhyan Vohera", jobTitle: "Director" },
];

const OVERRIDES = {};

const hash = (text) => {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
};

export const blogAuthorFor = (blog) => {
  const key = blog?.slug || blog?._id || "";
  if (OVERRIDES[key]) return OVERRIDES[key];
  return BLOG_AUTHORS[hash(key) % BLOG_AUTHORS.length];
};
