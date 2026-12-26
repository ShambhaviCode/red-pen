// Saving: what to take off before you pay, which app is cheaper, your goal, and the charges that keep coming back.
import { $, h, api, env, toast, money, still } from './kit.js';
import { savings, leaks, compare, goal, setGoal } from './money.js';
import { METHODS, methodFor, payload } from './pay.js';
import { currencyOf } from './world.js';
import { digits, readNumber, roundTo } from './currency.js';
import { convert } from './rates.js';
import { ratesFrom } from './extras.js';
import * as spike from './spike.js';
import { SAMPLES } from './samples.js';
import { exampleSubs } from './subs.js';
export { step } from './steps.js';

const real = () => spike.all().filter((b) => !env.live || !b.sample);
const list = (words) => new Intl.ListFormat('en').format(words);
export const savedWords = (bills = real()) => { const all = Object.entries(savings(bills)); return all.length ? list(all.map(([c, s]) => money(s.total, c))) : ''; };

/** Your own currency if you saved in it, otherwise the one you saved in most recently. */
const mainCurrency = (all) => { const own = currencyOf(env.country); return all[own] ? own : Object.keys(all)[0] || real()[0]?.bill.currency || own; };

// ---- Two carts ------------------------------------------------------------------------------
export function compareBox(rival, mine, onPick) {
  const cur = mine.bill.currency;
  if (rival.bill.currency !== cur) return h('p', { class: 'limit-line near' }, 'These two carts are in different currencies, so I can’t compare them.');
  const c = compare(rival, mine), win = c.cheaper && c[c.cheaper];
  const cart = (s, id) => h('dl', { class: `cart${win ? (c.cheaper === id ? ' wins' : ' loses') : ''}` }, h('dt', { class: 'shop', 'data-raw': true }, s.shop),
    ...[['Items', s.items], ['Fees, tax and offers', s.extras], ['Amount to pay', s.price]].map(([label, n], i) => h('div', {}, h('dt', {}, label), h('dd', { class: 'num' }, h('span', {}, money(n, cur), i === 2 && c.cheaper === id ? h('i', { class: 'loop', html: '<svg viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M236 12C176-2 62 2 24 28c-34 24 6 50 108 54 98 3 160-14 156-40C284 18 196 4 112 10"/></svg>' }) : null)))));
  return h('section', { class: 'versus' },
    h('h3', {}, win ? h('span', { 'data-raw': true }, win.shop) : null, win ? ` is ${money(c.diff, cur)} cheaper` : 'Both carts cost the same'),
    h('div', { class: 'carts' }, cart(c.a, 'a'), cart(c.b, 'b')),
    c.same ? null : h('p', { class: 'fine' }, 'The items aren’t written the same way in both, so check it’s the same order.'),
    win ? h('button', { class: 'plate', type: 'button', onclick: () => onPick(c.cheaper === 'a' ? rival : mine, c.diff) }, `Go with it and save ${money(c.diff, cur)}`) : null);
}

// ---- The goal -------------------------------------------------------------------------------
const barrel = (share) => h('div', { class: 'barrel', role: 'img', 'aria-label': `${Math.floor(share * 100)}% of the way there` }, h('i', { style: `--w:${Math.max(share > 0 ? 0.04 : 0, Math.min(1, share))}` }));

export function goalBox(redraw) {
  const g = goal(), all = savings(real()), cur = g?.currency || mainCurrency(all), total = all[cur]?.total || 0;
  const edit = () => {
    const f = { name: h('input', { value: g?.name || '', maxlength: 40, placeholder: 'A trip, a laptop, a rainy day' }), amount: h('input', { value: g?.amount || '', inputmode: 'decimal', placeholder: 'Amount' }) };
    const method = methodFor(cur), usable = method === 'upi' || method === 'sepa', to = h('input', { value: g?.to || '', maxlength: 64, placeholder: METHODS[method]?.hint || '', autocapitalize: 'off', spellcheck: 'false' }), who = h('input', { value: g?.who || '', maxlength: 60, autocomplete: 'name' });
    return h('form', { class: 'pay-form goal-form', onsubmit: (e) => {
      e.preventDefault();
      const amount = readNumber(f.amount.value, digits(cur)) || 0, account = to.value.trim();
      if (!f.name.value.trim() || !(amount > 0)) return toast('Give your goal a name and an amount.', true);
      if (usable && account && (!METHODS[method].ok(account) || !who.value.trim())) return toast('Check your savings account ID and the name on it, or leave both empty.', true);
      setGoal({ ...g, name: f.name.value.trim(), amount, currency: cur, moved: g?.moved || 0, to: usable ? account : '', who: who.value.trim() });
      redraw();
    } }, h('label', {}, 'What are you saving for?', f.name), h('label', {}, `How much, in ${cur}?`, f.amount),
    usable ? h('details', { class: 'bank' }, h('summary', {}, 'Add your savings account'), h('label', {}, METHODS[method].label, to), h('label', {}, 'Name on the account', who), h('p', { class: 'fine' }, 'Optional, and saved on this device only. It lets you move what you save with one scan.')) : null,
    h('button', { class: 'plate' }, 'Save my goal'), g ? h('button', { class: 'quiet', type: 'button', onclick: () => { setGoal(null); redraw(); } }, 'Remove it') : null);
  };
  const box = h('section', { class: 'goal' });
  if (!g) {
    const open = h('button', { class: 'plate', type: 'button', onclick: () => { box.replaceChildren(edit()); box.querySelector('input').focus(); } }, 'Set a savings goal');
    box.append(barrel(0), open);
    return box;
  }
  const share = total / g.amount, left = roundTo(total - (g.moved || 0), digits(g.currency));
  box.append(...[h('div', { class: 'goal-head' }, h('b', { 'data-raw': true }, g.name), h('span', {}, `${money(total, cur)} of ${money(g.amount, cur)}`)), barrel(share),
    share >= 1 ? h('p', { class: 'reached' }, 'You reached it. Every bit came out of bills.') : null,
    left > 0 ? h('div', { class: 'aside' }, h('p', {}, `${money(left, cur)} is still in your spending account. Move it before you spend it.`),
      h('div', { class: 'row-buttons' }, g.to ? h('button', { class: 'plate small', type: 'button', onclick: () => moveIt(g, left) }, 'Move it now') : null,
        h('button', { class: 'plate small', type: 'button', onclick: () => { setGoal({ ...g, moved: total }); redraw(); toast('Good. That’s really saved now.'); } }, 'I’ve moved it'))) : total > 0 ? h('p', { class: 'fine' }, 'All of it is in your savings.') : null,
    h('button', { class: 'quiet', type: 'button', onclick: () => { box.replaceChildren(edit()); box.querySelector('input').focus(); } }, 'Change my goal')].filter(Boolean));
  return box;
}

async function moveIt(g, amount) {
  const method = methodFor(g.currency), code = payload(method, { to: g.to, name: g.who, amount, currency: g.currency, note: g.name }), { qrSvg } = await import('./qr.js');
  $('qrBody').replaceChildren(h('h2', {}, 'Move it to savings'), h('div', { class: 'qr', html: qrSvg(code) }), h('div', { class: 'qr-sum', 'data-raw': true }, money(amount, g.currency)),
    method === 'upi' ? h('a', { class: 'plate', href: code }, 'Open my UPI app') : h('p', {}, 'Scan with a European banking app.'), h('p', { class: 'fine' }, 'Check the name and amount in the app before paying.'));
  $('qr').showModal();
}

// ---- Charges that keep coming back ----------------------------------------------------------
// ---- A plan for next month ------------------------------------------------------------------
let plan = null;
/** An agent on Sarvam puts your own bills and apps in order. It gets sums that are already done. With nothing saved yet, it shows how on samples. */
export function planBox(subs) {
  if (!env.live) return '';
  const own = real(), mine = own.length || subs.length;
  const box = h('div', { 'aria-live': 'polite' }), go = h('button', { class: 'plate small', type: 'button' }), name = () => { go.textContent = plan ? 'Plan it again' : mine ? 'Make my plan' : 'Try it with sample bills'; };
  const line = (tag, s) => h(tag, plan.by === 'agent' ? { 'data-raw': true } : {}, s);
  const show = () => box.replaceChildren(...(plan ? [h('ol', { class: 'plan', lang: plan.language }, ...plan.steps.map((s) => h('li', {}, line('b', s.do), line('span', s.why)))), h('p', { class: 'fine' }, plan.by === 'agent' ? 'A Sarvam agent chose the order. Red Pen did the sums.' : 'Red Pen put these in order by itself.')] : []));
  go.onclick = async () => {
    go.disabled = true;
    box.replaceChildren(h('p', { class: 'fine' }, 'The agent is going through the bills. This takes a few seconds.'));
    try {
      const bills = mine ? own.slice(0, 40) : ['phone', 'mumbai', 'shop'].map((k) => ({ bill: SAMPLES[k].bill, at: Date.now() }));
      plan = await api('plan', { language: env.lang, bills: bills.map(({ bill, at, saved, gone }) => ({ bill, at, saved, gone })), subs: mine ? subs : exampleSubs() });
    } catch (err) { toast(err.message, true); }
    show(); name();
    go.disabled = false;
  };
  show(); name();
  return h('section', { class: 'plan-box' }, h('h3', {}, 'A plan for next month'), h('p', {}, 'A Sarvam agent reads what you’ve checked and picks three things to do first.'), box, go);
}

export function leakBox() {
  const found = leaks(real()).slice(0, 4);
  if (!found.length) return null;
  const top = found[0].sum;
  return h('section', { class: 'leaks' }, h('h3', {}, 'Where your money leaks'), h('ul', {}, ...found.map((l, i) => h('li', {},
    h('b', { 'data-raw': true }, l.name), h('span', { class: 'num' }, money(l.sum, l.currency)),
    h('span', { class: 'hatch', 'aria-hidden': 'true', style: `--w:${l.sum / top};--i:${i}` }),
    h('p', {}, l.times > 1 ? `Paid ${l.times} times.` : 'Paid once so far.', l.yearly ? ` At this pace, about ${money(l.yearly, l.currency)} a year.` : ''), h('p', { class: 'way' }, l.tip)))));
}

/** The number at the top of the drawer counts up when it changes. */
let last = 0;
export function savedHead() {
  const all = Object.entries(savings(real()));
  const el = h('div', { class: 'sum' });
  if (!all.length) return h('p', { class: 'saved' }, real().length ? 'Nothing saved yet. Take something off a bill and it lands here.' : 'Check a bill and what you save lands here.');
  const cur = mainCurrency(Object.fromEntries(all)), s = Object.fromEntries(all)[cur], to = s.total, from = still.matches || last === to ? to : 0, t0 = performance.now();
  last = to;
  const tick = (t) => { const p = from === to ? 1 : Math.min(1, Math.max(0, t - t0) / 600); el.textContent = money(from + (to - from) * (1 - (1 - p) ** 3), cur); if (p < 1) requestAnimationFrame(tick); };
  tick(t0);
  const parts = [s.kept && `${money(s.kept, cur)} kept before paying`, s.back && `${money(s.back, cur)} refunded`, s.better && `${money(s.better, cur)} from the cheaper app`].filter(Boolean);
  const others = all.filter(([c]) => c !== cur), rest = others.map(([c, x]) => money(x.total, c)), whole = h('p', {});
  if (others.length) Promise.all(others.map(([c, x]) => convert(x.total, c, cur))).then((got) => { if (got.every((n) => n !== null)) whole.replaceChildren(`About ${money(roundTo(got.reduce((a, b) => a + b, to), digits(cur)), cur)} in all. `, ratesFrom()); });
  return h('div', { class: 'saved' }, el, h('p', {}, parts.join(', ')), rest.length ? h('p', {}, `Also ${list(rest)}.`) : null, whole);
}
