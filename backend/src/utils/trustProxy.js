/**
 * How many proxy hops Express should trust when reading the visitor's IP.
 * Rate limits key on that IP, so getting this wrong either lumps every
 * visitor into one counter (too few hops) or lets visitors fake their IP
 * (too many / `true`).
 *
 * TRUST_PROXY wins when set to a number. On Vercel (which sets VERCEL=1)
 * there is exactly one proxy layer, so 1 is the safe default if nobody set
 * it: without this, every visitor would share Vercel's address and five
 * enquiries from anyone would block the whole site.
 */
export const resolveTrustProxy = (env = process.env) => {
  const explicit = Number.parseInt(env.TRUST_PROXY ?? "", 10);
  if (!Number.isNaN(explicit)) return explicit;
  if (env.VERCEL) return 1;
  return false;
};

export default resolveTrustProxy;
