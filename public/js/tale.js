// The words of the front page story, worked out from the sample booking. The page shows them and the server speaks them.
import { check, toAsk, taxOnTop } from './check.js';
import { SAMPLES } from './samples.js';
import { money } from './currency.js';

export const { bill } = SAMPLES.flight;
export const cash = (v) => money(v, bill.currency);
const [bags, seats, fee, cover] = check(bill).flags;
export const found = { bags, seats, fee, cover }, tax = taxOnTop(check(bill).flags), off = toAsk(check(bill).flags) + tax, due = bill.total - off;
const round = (v) => cash(v).replace(/\.00$/, '');

export const BEATS = [
  ['Four seats to Goa.', `The booking says ${cash(bill.total)}, and the Pay button is right there.`],
  ['Two bags, charged as three.', `Two bags at ${round(2500)} each come to ${round(5000)}. They wrote ${round(7500)}.`],
  ['The same four seats, twice.', 'Four people are flying. Nobody needs eight seats.'],
  ['A fee that waited until the last screen.', 'The first price didn’t include it. India’s rules have a name for that: drip pricing.'],
  ['Insurance nobody chose.', 'Apps in India can’t slip it into your cart. You have to pick it yourself.'],
  ['Then the tax on all of it.', `Fix those four and GST drops by ${cash(tax)} too.`],
  ['That stays in your pocket.', `${Math.round((off / bill.total) * 100)}% of the trip, found before paying.`],
];
/** What the amount to pay is after each of them, and at the end what you keep. */
export const SUMS = [bill.total, ...[bags, seats, fee, cover].map((f, i, all) => bill.total - all.slice(0, i + 1).reduce((a, x) => a + x.amount, 0)), due, off];
/** One part as it is said: nobody reads out the paise. */
export const spoken = (i) => [i === BEATS.length - 1 ? `${cash(off)}.` : '', ...BEATS[i]].filter(Boolean).map((s) => s.replace(/(\d)\.\d\d(?!\d)/g, '$1'));
