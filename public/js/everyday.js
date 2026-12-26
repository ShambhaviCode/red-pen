// The list on the front page: bills people really get, and what tends to hide in them.
// Every amount is worked out by the same check that runs on your own bill.
import { $, h, money } from './kit.js';
import { check, toAsk, taxOnTop } from './check.js';
import { SAMPLES } from './samples.js';
import { paper, tool } from './papers.js';
import { exampleSubs } from './subs.js';
import { subTotals } from './subsmaths.js';

const ROWS = [
  ['flight', 'Flight tickets', 'Delhi to Goa', 'Seats charged twice, and insurance nobody chose'],
  ['cab', 'Cab ride', 'Bengaluru', 'A tip added before the ride'],
  ['hospital', 'Hospital stay', 'Hyderabad', 'The same test twice, and “miscellaneous”'],
  ['phone', 'Phone bill', 'Pune', 'A caller tune nobody asked for'],
  ['mumbai', 'Food delivery', 'Mumbai', 'A membership slipped into the cart'],
  ['dinner', 'Restaurant', 'Delhi', 'A service charge you can refuse'],
  ['shop', 'Supermarket', 'Chennai', 'More than the price on the pack'],
  ['newyork', 'Hotel', 'New York', 'A destination fee on top'],
  ['london', 'Concert tickets', 'London', 'Fees at checkout, and a wrong total'],
  ['berlin', 'World food', 'Berlin', 'One dish charged twice'],
];

const card = (art, props, name, place, trap, worth) => h('li', {}, h('button', { type: 'button', ...props }, h('span', { class: 'bed', 'aria-hidden': 'true', 'data-raw': true }, art),
  h('b', {}, name), place && h('small', {}, place), h('span', { class: 'trap' }, trap), worth && h('span', { class: 'worth', 'data-raw': true }, worth)));

/** add starts the visitor's own bill. */
export function everyday(open, add) {
  const cut = subTotals(exampleSubs()).INR, tools = $('toolList'), bills = $('everyday');
  tools.replaceChildren(
    card(tool('payday'), { id: 'openPayday' }, 'Payday plan', '', 'Savings go first, then the costly debt, then a buffer.'),
    card(tool('wait'), { id: 'openWait' }, 'Wait a day', '', 'A 24-hour pause before you buy something unplanned.'),
    card(tool('limit'), { id: 'openLimit' }, 'Monthly limit', '', 'One amount for the month, and a warning at 80%.'),
    card(tool('subs'), { id: 'openSubs' }, 'Subscriptions', '', `Cut two forgotten apps and keep ${money(cut.cutYear, 'INR')} a year.`),
  );
  bills.replaceChildren(
    ...ROWS.map(([id, name, city, trap]) => {
      const { bill } = SAMPLES[id], { flags } = check(bill), worth = toAsk(flags) + taxOnTop(flags);
      return card(paper(id), { 'data-sample': id, onclick: () => open(id) }, name, city, trap, money(worth, bill.currency));
    }),
    card(h('div', { class: 'pp-yours' }, h('i', {}, '+')), { onclick: add }, 'Yours', 'Any country', 'Rent, repairs, school, gym or courier. Add a photo and see.'),
  );
  // Each ring is drawn when its paper comes into view.
  const eye = new IntersectionObserver((seen) => seen.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); eye.unobserve(e.target); } }), { root: $('shutter'), threshold: 0.45 });
  [...tools.children, ...bills.children].forEach((li, i) => { li.style.setProperty('--turn', `${[-1.4, 2, 1.2, -1.8, -2.2, 1.6, -1, 2.4, 1.2, -1.8, 2, -1.3, 1.5, -2, 0][i]}deg`); eye.observe(li); });
}
