// The bills on the front page, drawn as the things they are: a boarding pass, a till roll, a phone screen, a concert ticket.
// The words and amounts on them come from the samples, and the red ring is on the line worth asking about.
import { h, money } from './kit.js';
import { SAMPLES } from './samples.js';
import { exampleSubs } from './subs.js';

const RING = '<svg class="ringed" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M262 8C190-3 60-2 18 15-14 30 14 54 120 57c98 2 178-6 176-29C294 8 210 1 96 6"/></svg>';
const bars = (seed, n = 34) => `<svg class="bars" viewBox="0 0 100 24" preserveAspectRatio="none">${Array.from({ length: n }, (_, i) => `<path d="M${(i * 100) / n + 1} 0v24" stroke-width="${0.8 + ((i * seed) % 5) * 0.42}"/>`).join('')}</svg>`;
const box = (cls, ...kids) => h('div', { class: cls }, ...kids);
const art = (cls, html) => h('div', { class: cls, html });
const small = (words) => h('small', {}, words);

/** The four monthly tools, with the same example numbers they open with. */
export function tool(id) {
  const rupees = (v) => money(v, 'INR').replace(/[.]00$/, '');
  if (id === 'payday') {
    const [pay, must, first] = [85000, 42000, 17000], cut = (cls, name, v) => h('div', { class: `cut-of ${cls}`, style: `--w:${v / pay}` }, h('span', {}, name), h('span', {}, rupees(v)));
    return box('pp pp-slip', small('Salary, 1 January'), h('b', { class: 'shop' }, rupees(pay)), cut('first hit', 'Savings, first', first), cut('must', 'Rent and bills', must), cut('rest', 'Yours to spend', pay - must - first));
  }
  if (id === 'wait') return box('pp-hang', art('string', '<svg viewBox="0 0 120 70"><path d="M60 0C40 22 84 34 60 66" fill="none" stroke="#dcebe2" stroke-width="2.4"/></svg>'), box('pp pp-tag', art('clock', `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/>${Array.from({ length: 24 }, (_, i) => `<path d="M50 9v${i % 6 ? 4 : 9}" transform="rotate(${i * 15} 50 50)"/>`).join('')}<path class="hand-h" d="M50 50V26"/><path class="hand-m" d="M50 50V16"/></svg>`), h('b', { class: 'shop' }, 'Headphones'), h('span', {}, rupees(24990)), h('em', {}, 'Ask me tomorrow')));
  if (id === 'limit') return box('pp pp-dial', art('dial', '<svg viewBox="0 0 200 116"><path class="arc" pathLength="1" d="M16 104a84 84 0 0 1 168 0"/><path class="fill" pathLength="1" d="M16 104a84 84 0 0 1 168 0"/><path class="over" pathLength="1" d="M16 104a84 84 0 0 1 168 0"/><g class="needle"><path d="M100 104 36 104"/><circle cx="100" cy="104" r="7"/></g></svg>'), h('b', { class: 'shop' }, `${rupees(12000)} spent`), small(`of ${rupees(15000)} this month`), h('em', {}, 'Slow down a little'));
  return paper('subs');
}

export function paper(id) {
  if (id === 'subs') {
    const subs = exampleSubs().filter((s) => s.cut);
    return box('pp pp-lock', box('lock-time', '7:30'), ...subs.map((s, i) => box(`note${i ? '' : ' hit'}`, h('b', {}, s.name), h('span', {}, `Renews tomorrow, ${money(s.amount, s.currency)}`), i ? null : art('', RING))));
  }
  const { bill } = SAMPLES[id], cur = bill.currency, bare = (v) => money(v, cur).replace(/^[^\d−-]+/, ''), all = [...bill.items, ...bill.charges];
  const short = (x) => `${x.qty > 1 ? `${x.qty} ` : ''}${x.name.split(',')[0]}`;
  /** One line of the bill by its place on it. ring marks the line in question. */
  const l = (i, ring = false) => h('div', { class: `l${ring ? ' hit' : ''}` }, h('span', {}, short(all[i])), h('span', {}, bare(all[i].amount)), ring && h('i', { html: RING }));
  const name = h('b', { class: 'shop' }, bill.shop);
  return {
    flight: () => box('pp pp-pass', box('pass-top', name, small('Boarding pass')), box('pass-way', h('b', {}, 'DEL'), h('i', {}, '✈'), h('b', {}, 'GOI')), l(2), l(3, true), art('pass-cut', bars(3))),
    cab: () => box('pp pp-cab', art('map', '<svg viewBox="0 0 240 92" preserveAspectRatio="xMidYMid slice"><path d="M-5 70 60 58 96 20 170 34 250 8M30 100 60 58M96 20 84-8M170 34 190 100M120 100 128 28" fill="none" stroke="#fff" stroke-width="7"/><path d="M34 63 60 58 96 20 170 34 205 22" fill="none" stroke="#10251f" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="34" cy="63" r="6" fill="#fff" stroke="#10251f" stroke-width="4"/><path d="M198 15h14v14h-14z" fill="#10251f"/></svg>'), name, l(0), l(3, true), l(1)),
    hospital: () => box('pp pp-ward', box('ward-top', art('cross', '<svg viewBox="0 0 30 30"><path d="M11 3h8v8h8v8h-8v8h-8v-8H3v-8h8z"/></svg>'), name), small('Discharge bill'), l(0), l(2), l(3, true), l(5)),
    phone: () => box('pp pp-tel', box('tel-top', name, h('span', {}, 'Bill')), box('tel-use', h('span', {}, '75 GB'), h('i', {})), l(0), l(2, true), l(1)),
    mumbai: () => box('pp pp-cart', box('cart-top', h('span', {}, 'Your cart'), name), l(0), l(1), h('div', { class: 'l tick hit' }, h('span', {}, h('i', { class: 'ticked' }, '✓'), all[6].name), h('span', {}, bare(all[6].amount)), h('i', { html: RING })), box('cart-pay', `Pay ${money(bill.total, cur)}`)),
    dinner: () => box('pp pp-roll', name, small('Table 7'), l(0), l(1), l(3), l(5, true), l(6)),
    shop: () => box('pp pp-roll pp-mart', name, l(0), h('div', { class: 'l hit' }, h('span', {}, short(all[1])), h('span', {}, bare(all[1].amount)), h('i', { html: RING })), h('div', { class: 'l dim' }, h('span', {}, 'MRP'), h('span', {}, bare(all[1].mrp))), l(2), art('', bars(7, 42))),
    newyork: () => box('pp pp-inn', art('moon', '<svg viewBox="0 0 40 40"><path d="M8 34V18a12 12 0 0 1 24 0v16M4 34h32M15 34V22h10v12"/></svg>'), name, small('Three nights'), l(0), l(2, true), l(3)),
    london: () => box('pp pp-gig', small('Live, one night only'), h('b', { class: 'act' }, 'The Paper Lanterns'), box('gig-row', h('span', {}, 'Standing'), h('span', {}, 'Doors 7 pm')), l(1, true), l(3), art('', bars(5, 46))),
    berlin: () => box('pp pp-roll pp-kasse', name, small('Quittung'), l(2), l(4), l(5, true), l(6)),
  }[id]();
}
