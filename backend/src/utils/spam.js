/**
 * Spam scoring for enquiries. Junk is never blocked or deleted, only tagged,
 * so a wrong guess costs a click in the admin ("Not spam"), never a lost
 * customer. To tune: edit the lists below.
 *
 * Strong phrases are sales pitches to us (agencies, finance, crypto); one is
 * enough. Weak words only count together. Copper/HVAC words pull the score
 * down, because a real buyer can mention "finance" or "website" in passing.
 */
export const SPAM_STRONG = [
  "seo", "search engine optimization", "digital marketing", "backlink",
  "guest post", "website design", "website development", "web development",
  "app development", "google ranking", "first page of google", "lead generation",
  "social media marketing", "marketing services", "business loan", "loan",
  "funding", "investor", "crypto", "bitcoin", "forex", "casino",
];

export const SPAM_WEAK = [
  "brass", "scrap", "finance", "insurance", "marketing", "we are suppliers",
  "we supply", "outsourcing", "virtual assistant", "unsubscribe",
];

export const RELEVANT_WORDS = [
  "copper", "tube", "tubes", "pipe", "pipes", "acr", "coil", "coils", "hvac",
  "refrigeration", "medical gas", "insulation", "fitting", "fittings",
  "quotation", "quote", "price", "rate", "rates", "size", "sizes", "od",
  "mm", "inch", "meter", "metre", "kg", "kg/m",
];

// Whole-word / whole-phrase match, case-insensitive.
const hasPhrase = (text, phrase) => {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
};

const SPAM_THRESHOLD = 2;

export const scoreSpam = ({ fullName, email, message, company } = {}) => {
  const text = [fullName, email, company, message]
    .filter((v) => typeof v === "string")
    .join(" ")
    .toLowerCase();

  let score = 0;
  const reasons = [];

  for (const phrase of SPAM_STRONG) {
    if (hasPhrase(text, phrase)) {
      score += 2;
      reasons.push(phrase);
    }
  }
  for (const word of SPAM_WEAK) {
    if (hasPhrase(text, word)) {
      score += 1;
      reasons.push(word);
    }
  }

  const links = (text.match(/https?:\/\/|www\./g) || []).length;
  if (links >= 3) {
    score += 2;
    reasons.push(`${links} links`);
  }

  const relevant = RELEVANT_WORDS.filter((w) => hasPhrase(text, w)).length;
  score -= Math.min(relevant, 2);

  const isSpam = score >= SPAM_THRESHOLD;
  return { isSpam, reason: isSpam ? `Matched: ${reasons.join(", ")}` : null };
};

export default scoreSpam;
