// Fair shares of a bill. Works in whole cents, so the shares always add up to the total.

import { roundTo } from './currency.js';

/** Item amounts after the problems found by check() are put right. */
export function corrected(bill, flags, fixed) {
  const items = bill.items.map((i) => i.amount);
  if (fixed) {
    for (const f of flags) {
      const [kind, n] = f.ref.split(':');
      if (kind === 'item') items[n] = Math.max(0, items[n] - f.amount);
    }
  }
  return items;
}

/**
 * total: what is really being paid. items: amounts per line. eaters[i]: indexes of the people who
 * shared line i, or an empty list when everyone did. Tax, service and discounts follow what each had.
 */
export function split({ total, items, eaters = [], people, digits = 2 }) {
  if (people < 1) return [];
  const had = new Array(people).fill(0);
  items.forEach((amount, i) => {
    const who = eaters[i]?.length ? eaters[i] : [...had.keys()];
    who.forEach((p) => { had[p] += amount / who.length; });
  });
  const sum = had.reduce((a, b) => a + b, 0);
  const unit = 10 ** digits, goal = Math.round(total * unit);
  const exact = had.map((v) => (sum > 0 ? (v / sum) * goal : goal / people));
  const out = exact.map(Math.floor);
  let left = goal - out.reduce((a, b) => a + b, 0);
  // Spare cents go to the largest remainders.
  for (const [i] of exact.map((v, i) => [i, v - Math.floor(v)]).sort((a, b) => b[1] - a[1])) if (left-- > 0) out[i]++;
  return out.map((v) => roundTo(v / unit, digits));
}
