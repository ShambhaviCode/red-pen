// Subscriptions and budget: what the small monthly charges add up to, what to cut, and when the next one hits.
import { $, h, env, api, toast, money, alertUser, nudge, store, MIC } from './kit.js';
import { limits, setLimit, spent } from './money.js';
import { cleanSubs, subTotals, perYear, nextRenewal, daysUntil, readSubs } from './subsmaths.js';
import { currencyOf } from './world.js';
import { digits, readNumber } from './currency.js';
import { record, micProblem } from './voice.js';
import * as spike from './spike.js';

const KEY = 'redpen.subs.v1', DAY = 864e5, day = (n) => new Date(Date.now() + n * DAY).toLocaleDateString('en-CA');
const OFTEN = { week: 'every week', month: 'every month', quarter: 'every 3 months', year: 'every year' };
const EACH = { week: 'a week', month: 'a month', quarter: 'every 3 months', year: 'a year' };
let subs = [];
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(saved)) subs = saved.filter((s) => s?.id && s.name && s.amount > 0); } catch { /* start empty */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(subs)); } catch { /* storage is off */ } };
const real = () => subs.filter((s) => !s.example);
export const subscriptions = () => real();

// Made-up apps, for a look around.
const EXAMPLE = [
  { name: 'ThinkPal AI Plus', amount: 1999, every: 'month', next: day(2) }, { name: 'WriteWell AI', amount: 1699, every: 'month', next: day(5), cut: true }, { name: 'FitKlub Gym', amount: 2499, every: 'month', next: day(6), cut: true },
  { name: 'Flixtra Family', amount: 1099, every: 'month', next: day(11) }, { name: 'CloudBox 2 TB', amount: 7800, every: 'year', next: day(74) },
];
export const exampleSubs = () => EXAMPLE.map((s) => ({ currency: 'INR', ...s }));

const add = (list) => {
  subs = real();
  for (const s of list) { const old = subs.find((o) => o.name.toLowerCase() === s.name.toLowerCase()); if (old) Object.assign(old, s); else subs.push({ id: `s${Date.now()}${subs.length}`, ...s }); }
  save();
  draw();
};
const change = (s, what) => { Object.assign(s, what); save(); draw(); };
const dateWords = (d) => new Date(`${d}T00:00:00`).toLocaleDateString(env.lang, { day: 'numeric', month: 'short' });

/** A calendar entry two days before the money goes. */
function remind(s, on) {
  const plain = (d) => d.replaceAll('-', ''), at = new Date(Date.parse(on) - 2 * DAY).toISOString().slice(0, 10), after = new Date(Date.parse(at) + DAY).toISOString().slice(0, 10), clean = (t) => t.replace(/[\\;,]/g, '\\$&');
  const file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Red Pen//EN', 'BEGIN:VEVENT', `UID:${s.id}@redpen`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${plain(at)}`, `DTEND;VALUE=DATE:${plain(after)}`, `SUMMARY:${clean(`${s.name} renews in 2 days for ${money(s.amount, s.currency)}. Still using it?`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Red Pen', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([file], { type: 'text/calendar' })), a = h('a', { href: url, download: 'renewal-reminder.ics' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function cancelNote(s, button) {
  const ask = `Please cancel my ${s.name} subscription (${money(s.amount, s.currency)} ${EACH[s.every]}), switch off automatic renewal, and confirm it in writing.`;
  button.disabled = true;
  let words = ask;
  if (env.live) try { words = (await api('say', { language: env.lang, online: true, cancel: true, shop: s.name, points: [ask] })).say; } catch { /* the plain version works too */ }
  button.disabled = false;
  const box = h('blockquote', { 'data-raw': true }, words);
  $('noteBody').replaceChildren(h('h2', {}, 'Cancel it'), box, h('div', { class: 'row-buttons' },
    h('button', { class: 'plate', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(words); toast('Copied.'); } catch { toast('Select the text and copy it.', true); } } }, 'Copy')),
  h('p', { class: 'fine' }, 'Send it to their support chat, or cancel under Subscriptions in your phone’s app store. Deleting the app doesn’t stop the charge.'));
  $('note').showModal();
}

function row(s) {
  const next = nextRenewal(s), left = next ? daysUntil(next) : null;
  const pick = (cut, label) => h('button', { type: 'button', 'aria-pressed': String(Boolean(s.cut) === cut), onclick: () => change(s, { cut }) }, label);
  const when = h('input', { type: 'date', 'aria-label': `When ${s.name} renews`, value: next || null, onchange: (e) => change(s, { next: e.target.value }) });
  return h('li', { class: s.cut ? 'cutting' : null },
    h('b', { 'data-raw': true }, s.name), h('span', { class: 'cost' }, h('span', { 'data-raw': true }, money(s.amount, s.currency)), ' ', h('small', {}, OFTEN[s.every])),
    h('p', {}, h('span', {}, `It costs ${money(perYear(s), s.currency)} in a year.`), ' ', next ? h('span', { class: left <= 3 && !s.cut ? 'soon' : null }, h('span', {}, left === 0 ? 'It renews today.' : left === 1 ? 'It renews tomorrow.' : 'Next renewal:'), left > 1 ? h('span', { 'data-raw': true }, ` ${dateWords(next)}`) : null) : null),
    h('div', { class: 'sub-tools' }, h('div', { class: 'switch', role: 'group', 'aria-label': `Keep or cut ${s.name}` }, pick(false, 'Keep'), pick(true, 'Cut')),
      s.cut ? h('button', { class: 'quiet', type: 'button', onclick: (e) => cancelNote(s, e.currentTarget) }, 'Write the message')
        : next ? h('button', { class: 'quiet', type: 'button', onclick: () => remind(s, next) }, 'Remind me') : h('label', { class: 'renews' }, 'Renews', when),
      h('button', { class: 'quiet', type: 'button', 'aria-label': `Remove ${s.name}`, onclick: () => { subs = subs.filter((o) => o !== s); save(); draw(); } }, 'Remove')));
}

function budget(cur, month) {
  const limit = limits()[cur], bills = spent(spike.all().filter((b) => !env.live || !b.sample), cur), sum = bills + month, share = limit ? sum / limit : 0;
  const field = h('input', { inputmode: 'decimal', 'aria-label': `Monthly budget in ${cur}`, placeholder: 'Amount', value: limit ?? null });
  const parts = limit ? h('div', { class: 'two-ink', role: 'img', 'aria-label': `${Math.round(share * 100)}% of your budget` }, h('i', { style: `--w:${Math.min(1, bills / limit)}` }), h('i', { class: 'apps', style: `--w:${Math.min(1 - Math.min(1, bills / limit), month / limit)}` })) : null;
  return h('section', { class: `sub-budget${share > 1 ? ' over' : ''}` }, h('h3', {}, 'Monthly budget'),
    limit ? h('p', {}, sum > limit ? `You are ${money(sum - limit, cur)} over your budget of ${money(limit, cur)}.` : `You have ${money(limit - sum, cur)} left this month, out of ${money(limit, cur)}.`) : h('p', {}, 'Set one amount for the month. Bills and subscriptions both count towards it.'),
    parts, limit ? h('p', { class: 'fine keys' }, h('span', {}, `Bills: ${money(bills, cur)}`), h('span', { class: 'apps' }, `Subscriptions: ${money(month, cur)}`)) : null,
    h('form', { class: 'limit-form', onsubmit: (e) => {
      e.preventDefault();
      const v = field.value.trim() ? readNumber(field.value, digits(cur)) : 0;
      if (!(v >= 0)) return toast('The budget has to be a number.', true);
      if (!v && !limit) return nudge(field, 'Type an amount first.');
      setLimit(cur, v);
      toast(v ? 'Budget set. I’ll speak up at 80%.' : 'Budget removed.');
      draw();
    } }, field, h('span', { 'data-raw': true }, cur), h('button', { class: 'plate small' }, 'Set')));
}

let stop = null;
function adder() {
  const field = h('input', { type: 'text', maxlength: 600, autocomplete: 'off', placeholder: 'AI app 1,999 a month, cloud 7,800 a year', 'aria-label': 'Your subscriptions' }), file = h('input', { type: 'file', accept: 'image/*', hidden: true });
  const go = h('button', { class: 'plate' }, 'Add'), mic = h('button', { class: 'mic', type: 'button', 'aria-label': 'Say them instead', 'aria-pressed': 'false', html: MIC }), shot = h('button', { class: 'quiet', type: 'button', onclick: () => file.click() }, 'Add a screenshot of my app store’s list');
  const home = currencyOf(env.country);
  const send = async (what) => {
    go.disabled = true;
    go.textContent = 'Reading';
    try {
      let found = null;
      if (env.live) try { found = (await api('subs', { ...what, currency: home })).subs; } catch (err) { if (!what.text || !readSubs(what.text, home).length) throw err; }
      found = cleanSubs(found || readSubs(what.text || '', home), home);
      if (!found.length) throw new Error('Try a name, an amount and how often you pay, like “music 119 a month”.');
      add(found);
      toast(found.length === 1 ? `${found[0].name} added.` : `${found.length} subscriptions added.`);
    } catch (err) { toast(err.message, true); go.disabled = false; go.textContent = 'Add'; }
  };
  const hush = async () => {
    const end = stop; stop = null;
    mic.setAttribute('aria-pressed', 'false');
    try {
      const clip = await end(), res = await fetch('api/dictate', { method: 'POST', headers: { 'Content-Type': clip.type }, body: clip }), data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'The server did not answer. Try again.');
      field.value = data.text;
      send({ text: data.text });
    } catch (err) { toast(micProblem(err), true); }
  };
  mic.onclick = async () => {
    if (stop) return hush();
    if (!env.live) return toast('Speaking needs the live app with a Sarvam key. Type them instead.');
    try { stop = await record({ onLevel: (v) => mic.style.setProperty('--loud', v), onLimit: hush }); mic.setAttribute('aria-pressed', 'true'); } catch (err) { toast(micProblem(err), true); }
  };
  file.onchange = async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    if (!env.live) return toast('Reading a screenshot needs the live app with a Sarvam key. Type them instead.');
    try {
      const img = await createImageBitmap(f), k = Math.min(1, 1500 / Math.max(img.width, img.height)), c = h('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      send({ image: c.toDataURL('image/jpeg', 0.82) });
    } catch { toast('That picture could not be opened. Try another screenshot.', true); }
  };
  return h('div', { class: 'sub-add' }, h('form', { onsubmit: (e) => { e.preventDefault(); const t = field.value.trim(); t ? send({ text: t }) : nudge(field, 'Type a name and an amount first.'); } }, field, go, mic), shot, file);
}

function draw() {
  const all = subTotals(subs), own = currencyOf(env.country), cur = all[own] || !Object.keys(all).length ? own : Object.keys(all)[0], t = all[cur] || { month: 0, year: 0, cutYear: 0, cutMonth: 0, cut: 0 };
  const rest = Object.entries(all).filter(([c]) => c !== cur), sorted = [...subs].sort((a, b) => (nextRenewal(a) || '9').localeCompare(nextRenewal(b) || '9'));
  $('subsBody').replaceChildren(...[
    h('h2', {}, 'Subscriptions and budget'),
    subs.length ? h('div', { class: 'saved' }, h('div', { class: 'sum', 'data-raw': true }, money(t.month, cur)), h('p', {}, `You pay this for subscriptions every month. In one year it adds up to ${money(t.year, cur)}.`), rest.length ? h('p', {}, `Every month you also pay ${rest.map(([c, x]) => money(x.month, c)).join(', ')}.`) : null)
      : h('p', { class: 'saved' }, 'Apps, streaming, cloud storage, the gym. Add them once and see what they cost in a year.'),
    t.cut ? h('p', { class: 'cut-line' }, t.cut === 1 ? `If you cancel it, you save ${money(t.cutYear, cur)} every year.` : `If you cancel these ${t.cut}, you save ${money(t.cutYear, cur)} every year.`) : null,
    adder(),
    subs.length ? h('ul', { class: 'subs' }, ...sorted.map(row)) : h('button', { class: 'plate white', type: 'button', onclick: () => openSubs(true) }, 'Show me an example'),
    subs.some((s) => s.example) ? h('p', { class: 'fine' }, 'These five are made up. They disappear when you add your own.') : null,
    budget(cur, t.month),
    subs.length && env.country === 'IN' ? h('p', { class: 'fine' }, 'In India, your bank has to tell you at least 24 hours before an automatic payment, and has to let you opt out of it. ', h('a', { href: 'https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13374', target: '_blank', rel: 'noopener' }, 'Reserve Bank of India, 2026')) : null,
  ].filter(Boolean));
}

/** Opens the drawer. With example set, an empty list fills with made-up apps. */
export function openSubs(example = false) {
  if (example && !real().length) subs = EXAMPLE.map((s, i) => ({ id: `e${i}`, currency: 'INR', example: true, ...s }));
  draw();
  if (!$('subs').open) $('subs').showModal();
}

/** Once a day, a word about anything that renews in the next two days. */
export function renewalsSoon() {
  const soon = real().filter((s) => !s.cut).map((s) => ({ s, next: nextRenewal(s) })).filter(({ next }) => next && daysUntil(next) <= 2);
  if (!soon.length || store.get('redpen.renewals') === day(0)) return;
  store.set('redpen.renewals', day(0));
  alertUser(soon.length === 1 ? `${soon[0].s.name} renews ${daysUntil(soon[0].next) === 0 ? 'today' : 'soon'}.` : `${soon.length} subscriptions renew soon.`, soon.length === 1 ? `${money(soon[0].s.amount, soon[0].s.currency)}. Still using it?` : 'Still using them all?');
}
/** For the chat, already added up. */
export const subNotes = () => ({ list: real().map(({ name, amount, currency, every, next, cut }) => ({ name, amount, currency, every, next, planning_to_cut: Boolean(cut) })), totals_by_currency: subTotals(real()) });
