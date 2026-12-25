// Today's exchange rates, for bills in another currency. Everything still works without them.
import { peg, roundTo, digits } from './currency.js';
const known = new Map();
export function rate(from, to) {
  const a = peg(from), b = peg(to), key = `${a} ${b}`;
  if (a === b) return Promise.resolve(1);
  if (!known.has(key)) known.set(key, fetch(`api/rate?from=${a}&to=${b}`).then(async (r) => { if (!r.ok) throw new Error('No rate'); return (await r.json()).rate; }).catch(() => { known.delete(key); return null; }));
  return known.get(key);
}
/** Null when there is no rate for one of the two. */
export async function convert(amount, from, to) { const r = await rate(from, to); return r ? roundTo(amount * r, digits(to)) : null; }
