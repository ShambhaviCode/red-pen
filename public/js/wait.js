// A day to think: things you nearly bought wait here for 24 hours. What you skip is added up.
import { $, h, env, api, toast, tidy as money, locale, nudge, store, alertUser, remindMe } from './kit.js';
import { DAY, waitTotals } from './paydaymaths.js';
import { cleanSubs, readSubs } from './subsmaths.js';
import { myPlan } from './payday.js';
import { micButton } from './mic.js';
import { currencyOf } from './world.js';

const KEY = 'redpen.wait.v1';
let items = [];
try { const saved = JSON.parse(store.get(KEY)); if (Array.isArray(saved)) items = saved.filter((i) => i?.id && i.name && i.amount > 0); } catch { /* start empty */ }
const save = () => store.set(KEY, JSON.stringify(items.filter((i) => !i.example).slice(0, 80)));
const real = () => items.filter((i) => !i.example);
export const waitNotes = () => ({ waiting: real().filter((i) => !i.done).map(({ name, amount, currency, due }) => ({ name, amount, currency, decide_after: new Date(due).toISOString() })), not_bought_by_currency: waitTotals(real()) });

// Made-up things, for a look around.
const examples = () => [
  { name: 'Noise-cancelling headphones', amount: 24990, at: Date.now() - 26 * 36e5 }, { name: 'Air fryer', amount: 8499, at: Date.now() - 3 * 36e5 }, { name: 'Third pair of sneakers', amount: 6999, at: Date.now() - 9 * DAY, done: 'skipped' },
].map((i, n) => ({ id: `w${n}`, currency: 'INR', due: i.at + DAY, example: true, ...i }));

export function addWait(list) {
  items = real();
  for (const i of list) items.unshift({ id: `w${Date.now()}${items.length}`, name: i.name, amount: i.amount, currency: i.currency, at: Date.now(), due: Date.now() + DAY });
  save();
}
const clock = (t) => new Date(t).toLocaleString(locale(), { weekday: 'short', hour: 'numeric', minute: '2-digit' });

function row(i) {
  const due = Date.now() >= i.due, mine = myPlan(), days = i.currency === currencyOf(env.country) && mine?.perDay > 0 ? Math.round(i.amount / mine.perDay) : 0;
  const close = (done, words) => { i.done = done; i.closed = Date.now(); save(); draw(); toast(words); };
  return h('li', {}, h('b', { 'data-raw': true }, i.name), h('span', { class: 'cost', 'data-raw': true }, money(i.amount, i.currency)),
    h('p', {}, due ? h('span', { class: 'soon' }, 'The day is over. Do you still want it?') : h('span', {}, 'Decide after'), due ? null : h('span', { 'data-raw': true }, ` ${clock(i.due)}.`), days > 1 ? h('span', {}, ` It’s ${days} days of your spending money.`) : null),
    h('div', { class: 'sub-tools' }, h('button', { class: 'plate small', type: 'button', onclick: () => close('skipped', `${money(i.amount, i.currency)} stays with you.`) }, 'Skip it'),
      due ? h('button', { class: 'plate small white', type: 'button', onclick: () => close('bought', 'Fine. You thought about it first.') }, 'I still want it')
        : h('button', { class: 'quiet', type: 'button', onclick: () => remindMe('decide.ics', { id: i.id, at: i.due, title: `Still want it? ${i.name}, ${money(i.amount, i.currency)}` }) }, 'Remind me then')));
}

function adder() {
  const field = h('input', { type: 'text', maxlength: 300, autocomplete: 'off', placeholder: 'Headphones 24,990', 'aria-label': 'What do you want, and what does it cost?' }), go = h('button', { class: 'plate' }, 'Add'), home = currencyOf(env.country);
  const send = async (text, spoken = false) => {
    go.disabled = true;
    try {
      let found = readSubs(text, home);
      // Short typed lines are read right here. Anything said or longer goes to Sarvam 105B first.
      if (env.live && (spoken || !found.length || text.split(/\s+/).length > 7)) try { found = cleanSubs((await api('subs', { text, currency: home, once: true })).subs, home); } catch (err) { if (!found.length) throw err; }
      if (!found.length) throw new Error('Try a name and a price, like “headphones 24,990”.');
      addWait(found); draw();
      toast('Added. Come back tomorrow and decide.');
    } catch (err) { toast(err.message, true); }
    go.disabled = false;
  };
  return h('div', { class: 'sub-add' }, h('form', { onsubmit: (e) => { e.preventDefault(); const t = field.value.trim(); t ? send(t) : nudge(field, 'Type a name and a price first.'); } }, field, go, micButton('Say it instead', (said) => { field.value = said; send(said, true); })));
}

function draw() {
  const open = items.filter((i) => !i.done).sort((a, b) => a.due - b.due), skipped = items.filter((i) => i.done === 'skipped'), kept = waitTotals(items), own = currencyOf(env.country), first = kept[own] ? own : Object.keys(kept)[0];
  $('waitBody').replaceChildren(...[
    h('h2', {}, 'Wait a day'),
    first ? h('div', { class: 'saved' }, h('div', { class: 'sum', 'data-raw': true }, money(kept[first].kept, first)), h('p', {}, kept[first].count === 1 ? 'You slept on it and let it go. That money is still yours.' : `You slept on ${kept[first].count} things and let them go. That money is still yours.`))
      : h('p', { class: 'saved' }, 'Saw something you didn’t plan to buy? Put it here and decide tomorrow.'),
    adder(),
    open.length ? h('ul', { class: 'subs' }, ...open.map(row)) : null,
    skipped.length ? h('details', { class: 'bank' }, h('summary', {}, 'What you skipped'), h('ul', { class: 'subs' }, ...skipped.map((i) => h('li', {}, h('b', { 'data-raw': true }, i.name), h('span', { class: 'cost', 'data-raw': true }, money(i.amount, i.currency)), h('div', { class: 'sub-tools' }, h('button', { class: 'quiet', type: 'button', onclick: () => { items = items.filter((o) => o !== i); save(); draw(); } }, 'Remove')))))) : null,
    items.some((i) => i.example) ? h('p', { class: 'fine' }, 'These three are made up. They disappear when you add your own.') : null,
  ].filter(Boolean));
}

export function openWait(show = false) {
  if (show && !real().length) items = examples();
  draw();
  if (!$('waitlist').open) $('waitlist').showModal();
}
/** Once per thing: its day is over. */
export function waitOver() {
  const due = real().filter((i) => !i.done && !i.told && Date.now() >= i.due);
  if (!due.length) return;
  due.forEach((i) => { i.told = true; });
  save();
  alertUser(due.length === 1 ? `Still want it? ${due[0].name}` : `${due.length} things are ready to decide.`, due.length === 1 ? `${money(due[0].amount, due[0].currency)}. Your day to think is over.` : 'Your day to think is over.');
}
