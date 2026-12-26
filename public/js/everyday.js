// The list on the front page: bills people really get, and what tends to hide in them.
// Every amount is worked out by the same check that runs on your own bill.
import { $, h, money } from './kit.js';
import { check, toAsk, taxOnTop } from './check.js';
import { SAMPLES } from './samples.js';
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

/** One bill from start to finish, with every figure worked out here. */
function worked(open) {
  const { bill } = SAMPLES.flight, { flags } = check(bill), cash = (n) => money(n, bill.currency);
  const [bag, seats, fee, cover] = flags, tax = taxOnTop(flags), off = toAsk(flags) + tax, line = (what, amount, cls) => h('div', { class: cls }, h('dt', {}, what), h('dd', { 'data-raw': true }, amount));
  $('worked').replaceChildren(
    line('Billed', cash(bill.total)),
    line('Extra bags, charged for 3 instead of 2', `−${cash(bag.amount)}`, 'cut'),
    line('Seats, listed twice', `−${cash(seats.amount)}`, 'cut'),
    line('A fee added at checkout', `−${cash(fee.amount)}`, 'cut'),
    line('Insurance nobody chose', `−${cash(cover.amount)}`, 'cut'),
    line('GST on those four', `−${cash(tax)}`, 'cut'),
    line('What you should pay', cash(bill.total - off), 'due'),
  );
  $('yearly').textContent = `That’s ${Math.round((off / bill.total) * 100)}% of the booking. It’s easy to miss when you only look at the total.`;
  $('openWorked').onclick = () => open('flight');
  $('proof').replaceChildren(h('span', {}, `This sample flight booking says ${cash(bill.total)}. It should say ${cash(bill.total - off)}.`), ' ', h('button', { type: 'button', class: 'quiet', onclick: () => open('flight') }, 'See why'));
}

export function everyday(list, open, openSubs) {
  worked(open);
  const cut = subTotals(exampleSubs()).INR;
  $('subsPitch').textContent = `Five apps can cost ${money(cut.month + cut.cutMonth, 'INR')} a month. Cut the two you stopped using and you keep ${money(cut.cutYear, 'INR')} a year.`;
  list.replaceChildren(
    h('li', {}, h('button', { type: 'button', id: 'subsRow', onclick: openSubs }, h('b', {}, 'App subscriptions'), h('small', {}, 'Every month'), h('span', { class: 'trap' }, 'The yearly cost of two forgotten apps'), h('span', { class: 'worth', 'data-raw': true }, money(cut.cutYear, 'INR')))),
    ...ROWS.map(([id, name, city, trap]) => {
    const { bill } = SAMPLES[id], { flags } = check(bill), worth = toAsk(flags) + taxOnTop(flags);
    return h('li', {}, h('button', { type: 'button', 'data-sample': id, onclick: () => open(id) },
      h('b', {}, name), h('small', {}, city), h('span', { class: 'trap' }, trap), h('span', { class: 'worth', 'data-raw': true }, money(worth, bill.currency))));
  }));
}
