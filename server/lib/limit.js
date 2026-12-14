// Per-instance request limiter. It slows guessing and bulk sign-ups; it is not a hard guarantee,
// because the platform may run more than one instance.
const hits = new Map();
export function allow(key, max, windowSecs) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + windowSecs * 1000 }); return true; }
  h.n += 1;
  return h.n <= max;
}
export const resetLimits = () => hits.clear();
