// The payday plan: move savings first, clear a costly debt, fill a buffer, and spend what is left. The sums are in paydaymaths.js.
import { $, h, env, api, toast, tidy, locale, store, remindMe } from './kit.js';
import { cleanPay, payPlan, nextPayday, STEEP } from './paydaymaths.js';
import { monthly } from './ics.js';
import { micButton } from './mic.js';
import { setLimit } from './money.js';
import { subTotals } from './subsmaths.js';
import { subscriptions, openSubs } from './subs.js';
import { METHODS, methodFor } from './pay.js';
import { moveIt } from './save.js';
import { currencyOf } from './world.js';
import { digits, readNumber } from './currency.js';

const KEY = 'redpen.payday.v1';
// Made-up numbers, for a look around.
const EXAMPLES = { INR: { income: 85000, must: 42000, share: 20, saved: 30000, owed: 40000, rate: 42, day: 1 }, other: { income: 4200, must: 2300, share: 20, saved: 900, owed: 1200, rate: 24, day: 1 } };
const NEAR = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CHF', 'SGD', 'NZD'];
let now = null, example = false;
const read = () => { try { return JSON.parse(store.get(KEY)); } catch { return null; } };
const cur = () => currencyOf(env.country), cash = (n) => tidy(n, cur());
const save = () => { if (!example) store.set(KEY, JSON.stringify(now)); };
/** Your own plan, for the chat and the wait list. Never the example. */
export const myPlan = () => { const p = read(); return p?.income ? payPlan(p, cur(), 0) : null; };
export const payNotes = () => { const p = read(), plan = myPlan(); return plan && !plan.short ? { move_first_on_payday: plan.move, left_to_spend_each_month: plan.spend, a_day: plan.perDay, months_until_debt_is_gone: plan.debt?.months ?? null, months_until_three_month_buffer: plan.three.months, currency: cur(), next_payday: nextPayday(p.day || 1) } : null; };

const monthName = (day) => new Date(`${day}T00:00:00`).toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
const dateName = (day) => new Date(`${day}T00:00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
const count = (n) => (n === 1 ? '1 month' : `${n} months`);

/** The road: what the money that goes first does, in order. */
function road(p) {
  const by = (n) => (n === 0 ? h('em', {}, 'Done') : n ? h('em', { 'data-raw': true }, monthName(nextPayday(now.day || 1, n - 1))) : null), steps = [];
  const step = (title, when, ...words) => steps.push(h('li', {}, h('b', {}, title), when, ...words.filter(Boolean).map((w) => h('span', {}, w))));
  if (p.steep) {
    if (p.stuck) step('Clear the costly debt', null, `The interest alone is about ${cash(p.firstInterest)} a month, and ${cash(p.move)} doesn’t cover it. Put a bigger share first, or ask the bank for a lower rate.`);
    else step('Clear the costly debt', by(p.debt.months), `It costs about ${cash(p.firstInterest)} in interest this month. Paid this way it’s gone in ${count(p.debt.months)}, for ${cash(p.debt.interest)} of interest in all.`);
  }
  step('Fill a 3-month buffer', by(p.three.months), p.three.months === 0 ? `You already have the ${cash(p.three.target)} it takes.` : `That is ${cash(p.three.target)}, enough for three months of must-pays. A surprise bill won’t need a loan.`);
  step('Grow it to 6 months', by(p.six.months), p.six.months === 0 ? `You already have the ${cash(p.six.target)} it takes.` : `${cash(p.six.target)} in all. After that, the same amount is free for a goal, a deposit or an investment you choose.`);
  return h('ol', { class: 'plan road' }, ...steps);
}

function result(head, foot) {
  const p = payPlan(now, cur()), next = nextPayday(now.day || 1);
  if (!p) { head.replaceChildren(h('p', { class: 'saved' }, 'Fill in what comes in and what you must pay. The plan appears here.')); foot.replaceChildren(); return; }
  if (p.short !== undefined) {
    head.replaceChildren(h('div', { class: 'saved' }, h('div', { class: 'sum short', 'data-raw': true }, cash(p.short)), h('p', {}, p.short ? 'Your must-pays are this much more than what comes in. Bring them down first, and start with what renews by itself.' : 'Your must-pays take everything that comes in. Bring them down first, and start with what renews by itself.')));
    foot.replaceChildren(h('div', { class: 'row-buttons' }, h('button', { class: 'plate', type: 'button', onclick: () => { $('payday').close(); openSubs(); } }, 'Look at my subscriptions')));
    return;
  }
  head.replaceChildren(h('div', { class: 'saved' }, h('div', { class: 'sum', 'data-raw': true }, cash(p.move)),
    h('p', {}, h('span', {}, 'Move this first. Next payday:'), h('b', { 'data-raw': true }, ` ${dateName(next)}`)),
    h('p', {}, `You still have ${cash(p.spend)} to spend, about ${cash(p.perDay)} a day.`),
    p.capped ? h('p', { class: 'limit-line near' }, `${now.share}% doesn’t fit after your must-pays, so this is everything that’s left.`) : null));
  // What the subscriptions marked "Cut" would do to the plan.
  const cut = subTotals(subscriptions())[cur()], freed = cut?.cutMonth || 0, faster = freed ? payPlan(now, cur(), freed) : null, sooner = faster && p.three.months && faster.three.months ? p.three.months - faster.three.months : 0;
  const method = methodFor(cur()), upi = method === 'upi' || method === 'sepa', to = h('input', { value: now.to || '', maxlength: 64, placeholder: METHODS[method]?.hint || '', autocapitalize: 'off', spellcheck: 'false' }), who = h('input', { value: now.who || '', maxlength: 60, autocomplete: 'name' });
  foot.replaceChildren(...[
    p.move > 0 ? road(p) : h('p', { class: 'limit-line near' }, 'Pick a share to put first, and the dates appear here.'),
    now.owed > 0 && now.rate > 0 && !p.steep ? h('p', { class: 'fine' }, `Below ${STEEP}% a year a loan isn’t the expensive kind. Keep its normal payment inside your must-pays and fill the buffer first.`) : null,
    freed ? h('p', { class: 'cut-line' }, sooner > 0 ? `The subscriptions you marked Cut free ${cash(freed)} a month. Your buffer is full ${count(sooner)} sooner.` : `The subscriptions you marked Cut free another ${cash(freed)} a month.`) : null,
    p.move > 0 ? h('div', { class: 'row-buttons' },
      h('button', { class: 'plate', type: 'button', onclick: () => { remindMe('payday-reminder.ics', { id: 'payday', day: next, rule: monthly(now.day || 1), title: `Payday. Move ${cash(p.move)} to savings before you spend.` }); toast('Open the file to add it to your calendar. It repeats every payday.'); } }, 'Remind me every payday'),
      p.spend > 0 ? h('button', { class: 'plate white', type: 'button', onclick: () => { setLimit(cur(), p.spend); toast(`Your monthly limit is now ${cash(p.spend)}. I’ll speak up at 80%.`); } }, 'Make the rest my monthly limit') : null) : null,
    p.move > 0 && upi ? h('details', { class: 'bank' }, h('summary', {}, method === 'upi' ? 'Move it now with UPI' : 'Move it now with a QR code'), h('form', { class: 'pay-form', onsubmit: (e) => {
      e.preventDefault();
      if (!METHODS[method].ok(to.value.trim()) || !who.value.trim()) return toast('Check your savings account ID and the name on it.', true);
      now.to = to.value.trim(); now.who = who.value.trim(); save();
      moveIt({ currency: cur(), to: now.to, who: now.who, name: 'Pay myself first' }, p.move);
    } }, h('label', {}, METHODS[method].label, to), h('label', {}, 'Name on the account', who), h('button', { class: 'plate white' }, 'Open the payment'), h('p', { class: 'fine' }, 'Use your own savings account. The details stay on this device.'))) : null,
    p.move > 0 ? h('p', { class: 'fine' }, `Red Pen can’t move money by itself. To make it automatic, set a standing instruction or a recurring deposit of ${cash(p.move)} in your bank’s app for the day after payday.`) : null,
  ].filter(Boolean));
}

function draw() {
  const head = h('div', { 'aria-live': 'polite' }), foot = h('div'), note = h('p', { class: 'fine', hidden: !example }, 'These numbers are made up. Type over them with yours.');
  const run = () => result(head, foot), show = (n) => (n ? new Intl.NumberFormat(cur() === 'INR' ? 'en-IN' : 'en', { maximumFractionDigits: 2 }).format(n) : '');
  const field = (key, label, hint) => {
    const input = h('input', { inputmode: 'decimal', name: key, value: show(now[key]), placeholder: hint || '0', autocomplete: 'off', oninput: () => {
      const n = input.value.trim() ? readNumber(input.value, key === 'day' ? 0 : digits(cur())) : 0;
      if (example) { example = false; note.hidden = true; }
      now[key] = cleanPay({ [key]: n })[key];
      save();
      run();
    } });
    return h('label', {}, label, input);
  };
  const chips = h('div', { class: 'picks', role: 'group', 'aria-label': 'How much goes first' }, ...[10, 20, 30].map((n) => h('button', { type: 'button', 'data-raw': true, 'aria-pressed': String(now.share === n), onclick: (e) => { now.share = n; [...e.currentTarget.parentElement.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); save(); run(); } }, `${n}%`)));
  const speak = micButton('Say your numbers', async (said) => {
    try {
      const got = await api('payday', { text: said });
      if (example) now = { ...cleanPay({}), share: 20, day: 1 };
      example = false;
      for (const [k, v] of Object.entries(got.numbers)) if (v > 0) now[k] = v;
      save(); draw();
      toast('Filled in. Check the numbers.');
    } catch (err) { toast(err.message, true); }
  });
  $('paydayBody').replaceChildren(h('h2', {}, 'Payday plan'), head,
    h('div', { class: 'say-it' }, speak, h('p', {}, h('b', {}, 'Say it in one go'), h('span', {}, '“I earn 85,000. Rent and bills are 42,000. I owe 40,000 on my card at 42%.”'))),
    h('form', { class: 'money-form', onsubmit: (e) => e.preventDefault() },
      field('income', 'Comes in each month'), field('must', 'Must-pays: rent, food, bills'),
      h('div', { class: 'share' }, h('span', {}, 'Put first'), chips), field('day', 'Payday, day of the month', '1'),
      field('saved', 'Already saved for emergencies'), field('owed', 'Owed on a card or loan'), field('rate', 'Its interest, % a year')),
    note, foot);
  run();
}

export function openPayday(show = false) {
  const saved = read();
  example = false;
  if (saved?.income) now = { ...cleanPay(saved), to: saved.to, who: saved.who };
  else if (show && (cur() === 'INR' || NEAR.includes(cur()))) { now = { ...(EXAMPLES[cur()] || EXAMPLES.other) }; example = true; } else now = { ...cleanPay(saved || {}), share: 20, day: saved?.day || 1 };
  draw();
  if (!$('payday').open) $('payday').showModal();
  $('payday').scrollTop = 0;
}
