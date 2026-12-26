import { check, toAsk, taxOnTop } from './check.js';
import { split, corrected } from './split.js';
import { drawCard, confetti } from './card.js';
import { SAMPLES } from './samples.js';
import { mark, clear, stop } from './pen.js';
import { rosette } from './rosette.js';
import { mountPen } from './bigpen.js';
import { openSubs, renewalsSoon, subscriptions } from './subs.js';
import { subTotals } from './subsmaths.js';
import { everyday } from './everyday.js';
import { record, micProblem, say, hush } from './voice.js';
import { $, h, env, api, toast, nudge, reveal, still, wait, alertUser, money as inCurrency, MIC, BARS } from './kit.js';
import { ALL_COUNTRIES, currencyOf, countryName, ownName, isRtl, INDIAN } from './world.js';
import { firstPlace, worldPicker } from './worldpick.js';
import { setLanguage, t } from './i18n.js';
import { limitLine, watchLimit, budgetBox, lateRefunds, calendar, exportBills, bankBox, payBox, payTo, payWords, showQr, voiceNote, theirReply, ratesFrom } from './extras.js';
import { limits } from './money.js';
import { weeklyBox } from './cowork.js';
import { step, compareBox, goalBox, planBox, leakBox, savedHead, savedWords } from './save.js';
import { tear, correct, roll } from './paper.js';
import { readAloud, setupReader, warm, VOICED } from './reader.js';
import { CURRENCIES, currencyName, digits, readNumber, roundTo } from './currency.js';
import { convert } from './rates.js';
import { setupTalk, openTalk, talkLanguageChanged } from './talk.js';
import { crew, newSlip } from './crew.js';
import { scan } from './scan.js';
import { setupGuide, tell, greetAgain, voiceOn } from './guide.js';
import * as spike from './spike.js';

const dir = (l) => (isRtl(l) ? 'rtl' : 'ltr');
firstPlace();
let lang = env.lang, live = false, moods = false;
const CLONED = ['en', 'as', 'bn', 'gu', 'hi', 'kn', 'ml', 'mr', 'od', 'pa', 'ta', 'te'];
const ready = fetch('api/health').then((r) => r.json()).then((d) => { env.live = live = Boolean(d.ready); env.moods = moods = Boolean(d.moods); env.calls = Boolean(d.calls); }).catch(() => {});

// ---- State ----------------------------------------------------------------------------------
let job = 0;          // goes up whenever a new bill starts, so late answers are dropped
let now = null;       // { id, bill, sample, photo, flags, extraTax, words: {}, says: {} }
let stopMic = null;
let stage = 'before';  // before: not paid yet, so things can still be taken off. paid: get it back.
// What was taken off the items themselves, apart from fees.
const fixedItems = () => ticked().filter((f) => f.ref.startsWith('item')).reduce((n, f) => n + f.amount, 0);
let rival = null;      // the first of two carts being compared
let bigPen = null;

const money = (n, cur = now.bill.currency) => inCurrency(n, cur);

// Whole amounts read better without the zeros: ₹295, but £9.13.
const tidy = (n) => (Number.isInteger(n) ? money(n).replace(/\.0+(?=\D*$)/, '') : money(n));

function view(name) {
  if (document.body.dataset.view === name) return;
  document.body.dataset.view = name;
  const home = name === 'home';
  $('counter').inert = home;
  $('shutter').inert = !home;
  bigPen?.awake(home);
  scrollTo(0, 0);
}

function goHome() {
  job++;
  stop();
  hush();
  stopMic?.().catch(() => {});
  stopMic = null;
  view('home');
}

// ---- The bill -------------------------------------------------------------------------------
function drawBill() {
  $('paper').classList.remove('preview');
  const { bill, sample } = now;
  const row = (ref, name, detail, amount, cls = '') => h('button', { class: `line ${cls}`, 'data-ref': ref, onclick: () => editLine(ref) },
    h('span', { class: 'n' }, name), h('span', { class: 'a' }, money(amount)), detail && h('small', {}, detail));
  const country = h('select', { class: 'country', 'aria-label': 'Country, for local rules', onchange: (e) => { bill.country = e.target.value; recheck(); } },
    ...ALL_COUNTRIES.map((c) => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1])).map(([c, n]) => h('option', { value: c }, n)));
  if (!ALL_COUNTRIES.includes(bill.country)) bill.country = env.country;
  country.value = bill.country;
  const coin = h('select', { class: 'country', 'aria-label': 'Currency', onchange: (e) => { bill.currency = e.target.value; now.changed = true; recheck(); } }, ...CURRENCIES.map((c) => h('option', { value: c }, `${c}, ${currencyName(c)}`)));
  if (!CURRENCIES.includes(bill.currency)) bill.currency = currencyOf(bill.country);
  coin.value = bill.currency;
  $('paper').replaceChildren(
    h('header', {}, h('h2', {}, bill.shop), bill.date && h('span', { class: 'meta' }, bill.date), h('div', { class: 'where' }, country, coin)),
    h('hr', { class: 'rule' }),
    ...bill.items.map((i, n) => row(`item:${n}`, i.name, i.qty && i.rate ? `${i.qty} × ${money(i.rate)}` : i.qty > 1 ? `× ${i.qty}` : '', i.amount)),
    h('hr', { class: 'rule' }),
    ...(bill.subtotal !== null ? [row('subtotal', 'Subtotal', '', bill.subtotal)] : []),
    ...bill.charges.map((c, n) => row(`charge:${n}`, c.percent ? `${c.name} ${c.percent}%` : c.name, '', c.amount)),
    ...(bill.total !== null ? [h('hr', { class: 'rule' }), row('total', 'Total', '', bill.total, 'total')] : []),
    ...(sample ? [h('p', { class: 'sample-tag' }, 'Sample order from a made-up company')] : []),
  );
}

// Feeds the paper out of the printer one line at a time.
async function printBill(mine) {
  const paper = $('paper'), win = $('window');
  win.classList.remove('done');
  $('printer').classList.remove('away');
  $('printer').classList.add('busy');
  $('editHint').hidden = true;
  await document.fonts.ready;
  const full = paper.offsetHeight;
  if (!still.matches) {
    const stops = [...paper.children].slice(1).map((el) => el.offsetTop + el.offsetHeight).concat(full);
    const frames = [{ transform: `translateY(${full}px)`, offset: 0 }];
    stops.forEach((y, i) => {
      const a = (i + 0.5) / stops.length, b = (i + 1) / stops.length;
      const at = `translateY(${full - y}px)`;
      frames.push({ transform: at, offset: a }, { transform: at, offset: b });
    });
    frames.at(-1).transform = 'translateY(0)';
    await paper.animate(frames, { duration: Math.min(1300, 85 * stops.length), easing: 'linear' }).finished.catch(() => {});
  }
  if (mine !== job) return;
  $('printer').classList.remove('busy');
  $('printer').classList.add('away');
  win.classList.add('done');
  // The bill stays beside the list while you work through it, even when it is taller than the window.
  win.parentElement.style.setProperty('--stick', `${Math.min(92, innerHeight - full - 90)}px`);
  $('editHint').hidden = false;
}

function editLine(ref) {
  const { bill } = now;
  const [kind, i] = ref.split(':');
  const target = kind === 'item' ? bill.items[i] : kind === 'charge' ? bill.charges[i] : null;
  const form = $('editForm'), f = form.elements;
  const shown = (n) => (n === null || n === undefined ? '' : String(n));
  form.querySelectorAll('[data-only]').forEach((l) => { l.hidden = l.dataset.only !== kind; });
  f.name.closest('label').hidden = !target;
  f.name.value = target?.name ?? kind;
  f.qty.value = shown(target?.qty);
  f.rate.value = shown(target?.rate);
  f.percent.value = shown(target?.percent);
  f.amount.value = shown(target ? target.amount : bill[kind]);
  const box = $('editLine');
  box.returnValue = '';
  box.onclose = () => {
    if (box.returnValue !== 'save') return;
    const num = (v) => readNumber(v, digits(bill.currency));
    const amount = num(f.amount.value);
    if (amount === null) return toast('The amount has to be a number. Nothing was changed.', true);
    if (!target) bill[kind] = amount;
    else {
      const renamed = target.name !== f.name.value.trim();
      Object.assign(target, { name: f.name.value.trim(), amount });
      if (kind === 'item') Object.assign(target, { qty: num(f.qty.value), rate: num(f.rate.value) });
      else { target.percent = num(f.percent.value); if (renamed) { delete target.type; delete target.sure; } }
    }
    now.changed = true;
    recheck();
  };
  box.showModal();
}

function recheck() {
  Object.assign(now, { words: {}, says: {}, party: null, payLine: null });
  drawBill();
  result(++job);
}

// ---- Results --------------------------------------------------------------------------------
async function result(mine, redo = false) {
  const found = redo ? now : check(now.bill, money);
  now.more = h('div', { class: 'row-buttons after-pay' });
  Object.assign(now, { flags: found.flags, itemsTotal: found.itemsTotal });
  hush();
  if (!found.flags.length) {
    clear($('paper'));
    now.ui = null;
    const versus = h('div');
    $('side').replaceChildren(
      stageSwitch(redo), versus, h('div', { class: 'stamp' }, 'All good'),
      h('h2', {}, 'The sums are right.'),
      h('p', { class: 'extra' }, 'Nothing here looks out of place. I can’t see the price you were first shown, so check it matches.'),
      ...[limitLine(now.id, now.bill)].filter(Boolean), verdict('clean'), crew, askBox(), ...(now.stage === 'paid' ? [bankBox(now.bill), theirReply()] : []), h('div', { class: 'done-wrap' }, doneBox()), now.more, smallPrint());
    paintVersus(versus);
    showVersus();
    if (!redo) tell('The sums are right. Nothing to take off.');
    return;
  }
  const ui = now.ui = { sum: h('div', { class: 'sum' }), head: h('h2'), extra: h('p', { class: 'extra' }), limit: h('div'), fx: h('p', { class: 'extra' }), list: h('ol', { class: 'flags' }), say: h('section', { class: 'say' }), done: h('div', { class: 'done-wrap' }), versus: h('div') };
  ui.verdict = verdict(now.stage === 'paid' ? 'found' : 'before');
  $('side').replaceChildren(stageSwitch(redo), ui.versus, ui.sum, ui.head, ui.extra, ui.fx, ui.limit, ui.verdict, crew, ui.list, ...(now.stage === 'paid' ? [ui.say, askBox(), bankBox(now.bill), theirReply(), ui.done] : [ui.done, now.more, ui.say, askBox()]), smallPrint());
  const line = limitLine(now.id, now.bill);
  if (line) ui.limit.append(line);
  drawFlags(ui.list);
  totals();
  fillSay(ui.say, mine);
  const total = toAsk(found.flags), withTax = now.stage === 'before';
  const lines = found.flags.map((f) => $('paper').querySelector(`[data-ref="${f.ref}"]`));
  if (redo) return;
  showVersus();
  let shown = 0;
  if (!still.matches && total > 0) ui.sum.textContent = tidy(0);
  await mark($('paper'), lines, (i) => {
    if (mine !== job || found.flags.some((f) => f.fine)) return;
    const from = shown;
    shown = cents(shown + found.flags[i].amount + (withTax ? found.flags[i].tax || 0 : 0));
    countUp(ui.sum, from, shown, mine);
  });
  if (mine !== job || !$('side').contains(ui.sum)) return;
  totals();
  if (total > 0) tell(now.stage === 'before' ? `You may not have to pay ${money(cents(total + taxOnTop(found.flags)))} of this. I circled why.` : `Ask for ${money(total)} back. I wrote the message for you.`);
}

const stageSwitch = (keep) => (keep && now.sw ? now.sw : (now.sw = h('div', { class: 'switch stage', role: 'group', 'aria-label': 'Have you paid?' }, ...[['before', 'Not paid yet'], ['paid', 'Already paid']].map(([v, t]) =>
  h('button', { type: 'button', 'aria-pressed': String(now.stage === v), onclick: () => { if (now.stage === v) return; setStage(v); now.stage = v; now.sw.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (v === 'before')))); result(++job, true); } }, t)))));
function setStage(v) {
  stage = v;
  $('stage').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stage === v)));
}

const cents = (n) => roundTo(n, digits(now.bill.currency));
const ticked = () => now.flags.filter((f) => f.done && !f.fine);
const kept = () => cents(ticked().reduce((a, f) => a + f.amount + (f.tax || 0), 0));
const price = () => cents((now.bill.total ?? now.itemsTotal) - (now.stage === 'before' ? kept() : 0));

function paintVersus(box) {
  const show = rival && rival.id !== now.id;
  box.replaceChildren(show ? compareBox(rival, { id: now.id, bill: now.bill, sample: now.sample, price: price(), fixed: fixedItems() }, (won, diff) => {
    const mine = won.id === now.id;
    spike.put({ id: won.id, at: Date.now(), bill: won.bill, sample: won.sample, saved: mine ? kept() : won.kept, how: 'kept', gone: mine ? ticked().map((f) => f.ref) : won.gone, better: diff, stage: 'before' });
    rival = null;
    count();
    watchLimit(won.bill.currency);
    openSpike(won.id);
    confetti($('spikeBody'));
  }) : '');
}

// On a phone the comparison sits below the bill, so go straight to it.
const showVersus = () => { if (rival && rival.id !== now.id && innerWidth <= 900) $('side').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); };

/** Remembers this cart, then asks for the same order from somewhere else. */
function findRival() {
  rival = { id: now.id, bill: now.bill, sample: now.sample, price: price(), fixed: fixedItems(), kept: kept(), gone: ticked().map((f) => f.ref) };
  const other = SAMPLES[now.sample]?.rival;
  if (other && !now.changed) return start({ id: `sample-${other}`, sample: other, bill: structuredClone(SAMPLES[other].bill), stage: 'before' });
  goHome();
  paintRivalNote();
}
function paintRivalNote() {
  $('rivalNote').hidden = !rival;
  $('rivalNote').replaceChildren(...(rival ? [h('span', {}, 'Now add the same order from another app.'), h('button', { class: 'quiet', onclick: () => { rival = null; paintRivalNote(); } }, 'Stop comparing')] : []));
}

/** Everything that depends on which problems are still open. */
function totals(from) {
  const { ui, flags } = now, early = now.stage === 'before', tax = taxOnTop(flags), total = early ? cents(toAsk(flags) + tax) : toAsk(flags);
  ui.sum.hidden = !(total > 0);
  ui.sum.textContent = tidy(total);
  paintVersus(ui.versus);
  ui.head.textContent = total > 0 ? (early ? 'you may not have to pay' : 'worth asking about') : flags.some((f) => f.fine) ? 'Nothing left to ask about' : 'Nothing to dispute, but worth knowing';
  ui.extra.hidden = early || !(total > 0 && tax >= 0.01);
  ui.extra.textContent = `Plus about ${money(tax)} of tax charged on top.`;
  ui.say.hidden = !(total > 0) || (now.stage === 'before' && now.bill.online);
  ui.verdict.hidden = !(total > 0);
  ui.done.replaceChildren(doneBox());
  const marks = $('paper').querySelectorAll('.marks path'), nos = $('paper').querySelectorAll('.marks .no');
  flags.forEach((f, i) => { marks[i]?.classList.toggle('off', Boolean(f.fine)); nos[i]?.classList.toggle('off', Boolean(f.fine)); });
  onPaper(from);
  inMyMoney(total);
}

/** The same amount in the reader's own currency, when the bill is in another one. */
async function inMyMoney(total) {
  const { ui, bill } = now, home = currencyOf(env.country);
  ui.fx.hidden = true;
  if (home === bill.currency || !(total > 0)) return;
  const mine = await convert(total, bill.currency, home);
  if (mine === null || now.ui !== ui || home !== currencyOf(env.country)) return;
  ui.fx.hidden = false;
  ui.fx.replaceChildren(`About ${money(mine, home)} at today’s rate. `, ratesFrom());
}

/** Shows on the bill itself what was taken off. Whole charges tear out, wrong sums get the right amount. */
function onPaper(from) {
  const { bill, flags } = now, before = now.stage === 'before', off = before ? kept() : 0;
  const marks = $('paper').querySelectorAll('.marks path'), nos = $('paper').querySelectorAll('.marks .no'), sums = new Map();
  flags.forEach((f, i) => {
    const line = $('paper').querySelector(`[data-ref="${f.ref}"]`), done = Boolean(before && f.done && !f.fine), rip = !['maths', 'mrp'].includes(f.kind);
    if (rip) tear(line, done, from);
    else sums.set(f.ref, (sums.get(f.ref) || 0) + (done ? f.amount : 0));
    marks[i]?.classList.toggle('gone', done && rip);
    nos[i]?.classList.toggle('gone', done && rip);
  });
  const was = (ref) => { const [k, i] = ref.split(':'); return k === 'item' ? bill.items[i].amount : k === 'charge' ? bill.charges[i].amount : bill[k]; };
  for (const [ref, less] of sums) if (ref !== 'total') correct($('paper').querySelector(`[data-ref="${ref}"]`), less > 0 ? money(cents(was(ref) - less)) : '');
  const total = $('paper').querySelector('[data-ref="total"]');
  if (total) correct(total, off > 0 ? money(price()) : '');
}

function countUp(el, from, to, mine) {
  if (still.matches || from === to) return void (el.textContent = tidy(to));
  const t0 = performance.now();
  const f = (t) => {
    if (mine !== job) return;
    const p = Math.min(1, Math.max(0, t - t0) / 420);
    const v = from + (to - from) * (1 - (1 - p) ** 3);
    el.textContent = tidy(Number.isInteger(to) ? Math.round(v) : v);
    if (p < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

async function drawFlags(list) {
  const mine = job, l = lang, { flags } = now;
  const paint = (words, code) => {
    if (!$('side').contains(list)) return;
    list.lang = code;
    list.replaceChildren(...flags.map((f, i) => {
      const line = $('paper').querySelector(`[data-ref="${f.ref}"]`);
      const fine = h('button', { class: 'fine-btn', lang: 'en' }, f.fine ? 'Put it back' : 'It’s fine, leave it');
      fine.onclick = () => { f.fine = !f.fine; f.done = false; now.says = {}; paint(words, code); totals(); fillSay(now.ui.say); list.querySelectorAll('.fine-btn')[flags.filter((x, k) => k < i && x.amount > 0).length]?.focus(); };
      const [todo, did] = step(f, now.bill.online), before = now.stage === 'before' && f.amount > 0 && !f.fine;
      const tick = before ? h('button', { class: 'did', type: 'button', 'aria-pressed': String(Boolean(f.done)), onclick: () => { f.done = !f.done; tick.setAttribute('aria-pressed', String(f.done)); totals(tick); } }, h('span', { class: 'box', html: '<svg viewBox="0 0 22 22" aria-hidden="true"><path pathLength="1" d="M4 11.5l5 5L19 4"/></svg>' }), did) : null;
      return h('li', { dir: dir(code), class: f.fine ? 'off' : null, onmouseenter: () => line.classList.add('lit'), onmouseleave: () => line.classList.remove('lit') },
        h('span', { class: 'no' }, String(i + 1)), h('b', {}, words?.[i * 2] || f.title), h('span', { class: 'amt' }, f.amount > 0 ? tidy(f.amount) : ''),
        h('p', {}, words?.[i * 2 + 1] || f.why),
        h('span', { class: 'src', lang: 'en', dir: 'ltr' }, f.url ? h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.rule) : '', f.url ? `. ${f.sure}.` : `${f.sure}.`),
        before ? h('p', { class: 'step' }, todo) : null, f.amount > 0 ? h('div', { class: 'choices' }, tick, fine) : null);
    }));
  };
  paint(now.words[l], now.words[l] ? l : 'en');
  if (l === 'en' || now.words[l]) return;
  if (!live) return;
  try {
    const { lines } = await api('words', { language: l, lines: flags.flatMap((f) => [f.title, f.why]) });
    if (mine !== job || l !== lang) return;
    now.words[l] = lines;
    paint(lines, l);
  } catch (err) { if (mine === job) toast(err.message, true); }
}

// Sample voices recorded ahead of time, if there are any.
let recorded = {};
fetch('audio/index.json').then((r) => r.json()).then((d) => { recorded = d; }).catch(() => {});
const recording = async (kind, code) => {
  const file = now.sample && recorded[`${now.sample} ${kind} ${code}`];
  if (!file) return null;
  const bytes = new Uint8Array(await (await fetch(`audio/${file}`)).arrayBuffer());
  let out = '';
  for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(out);
};

const clips = new Map();
/** Fetches a voice clip once per set of words. Null means use the device's own voice. */
function voice(text, language, { quiet = false, ...options } = {}) {
  if (!live) return Promise.resolve(null);
  const key = JSON.stringify([text, language, options]);
  if (!clips.has(key)) clips.set(key, api('speak', { text, language, ...options }).then((d) => d.audio).catch((err) => { clips.delete(key); if (!quiet) toast(err.message, true); return null; }));
  return clips.get(key);
}
/** Fetches a voice shortly after its button appears, or at once when somebody reaches for it. One at a time, and only while it is on screen. */
let queueing = Promise.resolve();
function later(button, ready = button.ready) {
  if (!live || !ready) return;
  let started = false;
  const go = () => { if (started || !button.isConnected || document.hidden) return null; started = true; return Promise.resolve(ready()).catch(() => {}); };
  for (const reach of ['pointerenter', 'focus', 'touchstart']) button.addEventListener(reach, go, { once: true, passive: true });
  setTimeout(() => { queueing = queueing.then(go); }, 900);
}
let talking = null;
async function talk(button, text, code, clip) {
  const again = talking === button;
  hush();
  talking?.classList.remove('talking', 'loading');
  talking = null;
  if (again) return;
  talking = button;
  button.classList.add('loading');
  const mp3 = await clip();
  if (talking !== button) return;
  button.classList.replace('loading', 'talking');
  const ok = await say(text, code, mp3);
  if (talking === button) talking = null;
  button.classList.remove('talking');
  if (!ok && !(live && VOICED.includes(code))) toast(live ? `Sarvam’s voices don’t speak ${ownName(code)} yet. The words are on screen to show or copy.` : `This device has no ${ownName(code)} voice. The words are on screen to show or copy.`);
}

/** The pen gives its opinion. moment is found, clean or refunded. */
function verdict(moment) {
  const box = h('div', { class: 'verdict' });
  const button = h('button', { class: 'plate white' }, h('span', { html: BARS, 'aria-hidden': 'true' }), 'Hear the pen’s verdict');
  let line = null;
  const write = async () => {
    const l = lang, open = now.flags.filter((f) => f.amount > 0 && !f.fine), key = `${moment} ${l} ${open.length}`;
    if (line?.key === key) return line;
    const own = (moment === 'found' || moment === 'before') && now.sample && !now.changed && !now.flags.some((f) => f.fine) && SAMPLES[now.sample].verdict;
    const total = money(toAsk(now.flags) + taxOnTop(now.flags));
    const taped = own?.[l] && recorded[`${now.sample} verdict ${l}`];
    if (live && !taped) {
      const d = await api('verdict', { language: l, moment, amount: total, points: open.map((f) => `${f.title}. ${f.why}`) });
      return (line = { key, code: l, text: d.text, script: d.script });
    }
    const words = own?.[l] || own?.en || { found: `${total}? I had to circle that. Go on, send the message. I’ll wait.`, before: `${total}, and you haven’t even paid yet. Good. Take it off, then press the button. Not before.`, kept: `${money(kept())} stays with you. I love it when they never get it in the first place.`, clean: 'Nothing. Not one mistake. I came all this way with a full cartridge, and the sums are perfect.', refunded: `They paid you back! ${total}. That’s the best thing I’ve ever drawn.` }[moment];
    return (line = { key, code: own?.[l] ? l : 'en', text: words, script: words, taped });
  };
  // Written and spoken ahead of time, so a tap starts it straight away.
  box.ready = async () => { const d = await write(); if (!d.taped) await voice(d.script, d.code, { role: 'pen', quiet: true }); };
  button.onclick = async () => {
    if (talking === button) return talk(button);
    button.classList.add('loading');
    let d;
    try { d = await write(); } catch (err) { button.classList.remove('loading'); return toast(err.message, true); }
    if (!box.isConnected) return;
    let quote = box.querySelector('q');
    if (!quote) box.append(quote = h('q'));
    if (quote.dataset.text !== d.text) { quote.dataset.text = d.text; quote.lang = d.code; quote.dir = dir(d.code); reveal(quote, d.text); }
    const pen = $('paper').querySelector('.pen');
    pen?.classList.add('chatty');
    await talk(button, d.text, d.code, () => (d.taped ? recording('verdict', d.code) : voice(d.script, d.code, { role: 'pen' })));
    pen?.classList.remove('chatty');
  };
  const read = h('button', { class: 'plate white', onclick: readBillAloud }, 'Read it to me');
  box.append(h('div', { class: 'row-buttons' }, button, read));
  later(button, box.ready);
  later(read, async () => warm(await opening()));
  return box;
}

/** The first thing the reader says. */
async function opening() {
  const code = VOICED.includes(lang) ? lang : 'en', total = `The total is ${money(now.bill.total ?? now.itemsTotal)}.`;
  return { text: `${now.bill.shop}. ${code === 'en' ? total : await t(total)}`, lang: code };
}

/** Reads the problems, what to do, then the whole bill. The line being read lights up while the bill is open. */
async function readBillAloud() {
  const { bill, id, stage: when } = now, code = VOICED.includes(lang) ? lang : 'en', tr = (s) => (code === 'en' ? s : t(s)), words = code === 'en' ? null : now.words[code];
  if (code !== lang && live) toast(`Sarvam’s voices don’t speak ${ownName(lang)} yet, so I’m reading in English.`);
  const open = now.flags.map((f, i) => [f, i]).filter(([f]) => !f.fine), sum = cents(toAsk(now.flags) + taxOnTop(now.flags)), parts = [];
  const add = (text, ref) => parts.push({ text, ref, lang: code });
  parts.push({ ...(await opening()), ref: 'total' });
  for (const [f, i] of open) add(`${words?.[i * 2] || (await tr(f.title))}. ${words?.[i * 2 + 1] || (await tr(f.why))}${when === 'before' && f.amount > 0 ? ` ${await tr(step(f, bill.online)[0])}` : ''}`, f.ref);
  add(await tr(sum > 0 ? (when === 'before' ? `Take these off and you keep ${money(sum)}.` : `It’s worth asking for ${money(sum)} back.`) : 'I found nothing to dispute.'));
  if (when === 'paid' && now.says[code]) { add(await tr('Here is the message to send.')); add(now.says[code].say); }
  add(await tr('Now the whole bill, line by line.'));
  bill.items.forEach((x, i) => add(`${x.name}, ${x.qty > 1 ? `${x.qty}, ` : ''}${money(x.amount)}.`, `item:${i}`));
  bill.charges.forEach((x, i) => add(`${x.name}, ${money(x.amount)}.`, `charge:${i}`));
  if (bill.total !== null) add(await tr(`The total is ${money(bill.total)}.`), 'total');
  readAloud(bill.shop, parts, (part) => {
    document.querySelectorAll('.line.read').forEach((l) => l.classList.remove('read'));
    if (part?.ref && now?.id === id) $('paper').querySelector(`[data-ref="${part.ref}"]`)?.classList.add('read');
  });
}

async function fillSay(box, mine = job) {
  const l = lang, open = now.flags.filter((f) => f.amount > 0 && !f.fine), turn = (now.turn = (now.turn || 0) + 1);
  if (!open.length) return;
  const online = now.bill.online;
  const title = h('h3', {}, online ? 'Send this to support' : 'Say this at the counter');
  const show = ({ say: words }, code) => {
    const play = h('button', { class: 'plate' }, h('span', { html: BARS, 'aria-hidden': 'true' }), online ? 'Hear it' : 'Say it aloud');
    let mood = 'friendly';
    play.onclick = () => talk(play, words, code, async () => (mood === 'friendly' && words === SAMPLES[now.sample]?.say[code] && (await recording('say', code))) || voice(words, code, moods ? { mood } : {}));
    play.ready = () => (mood === 'friendly' && words === SAMPLES[now.sample]?.say[code] && recorded[`${now.sample} say ${code}`] ? null : voice(words, code, moods ? { mood, quiet: true } : { quiet: true }));
    later(play);
    const how = moods ? h('div', { class: 'moods', role: 'group', 'aria-label': 'How it sounds' }, h('span', {}, 'Rehearse it'), ...[['friendly', 'Friendly'], ['puzzled', 'Puzzled'], ['firm', 'Fed up']].map(([v, t]) => {
      const b = h('button', { type: 'button', 'aria-pressed': String(v === mood) }, t);
      b.onclick = () => { mood = v; how.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if (talking === play) hush(), talking = null, play.classList.remove('talking', 'loading'); play.click(); };
      return b;
    })) : null;
    const quote = h('blockquote', { lang: code, dir: dir(code) });
    reveal(quote, words);
    const buttons = [h('button', { class: 'plate', onclick: () => copy(words) }, 'Copy'), h('button', { class: 'plate', onclick: () => share(words) }, 'Send it')];
    box.replaceChildren(title, quote, h('div', { class: 'row-buttons' }, ...(online ? [...buttons, play] : [play, ...buttons])), ...(how ? [how] : []),
      h('div', { class: 'row-buttons more' }, h('button', { class: 'plate white', onclick: () => openTalk('practice') }, 'Practise first'), CLONED.includes(code) ? h('button', { class: 'plate white', onclick: () => voiceNote(words, code) }, 'Voice note, my voice') : null));
  };
  if (now.says[l]) return show(now.says[l], l);
  const prepared = now.sample && !now.changed && !now.flags.some((f) => f.fine) && SAMPLES[now.sample].say;
  if (!live || prepared?.[l]) {
    const code = prepared?.[l] ? l : 'en';
    show({ say: prepared?.[code] || plainAsk(open) }, code);
    if (code !== l) toast(prepared ? `${ownName(l)} needs the live app with a Sarvam key. The demo has English, हिन्दी, Español and Français.` : 'In the demo, a changed message is in English only.');
    return;
  }
  box.replaceChildren(title, h('blockquote', {}, 'Finding the right words'));
  try {
    const data = await api('say', { language: l, online, shop: now.bill.shop, points: open.map((f) => f.ask) });
    if (mine !== job || l !== lang || turn !== now.turn) return;
    now.says[l] = data;
    show(data, l);
  } catch (err) {
    if (mine !== job || l !== lang || turn !== now.turn) return;
    show({ say: plainAsk(open) }, 'en');
    toast(err.message, true);
  }
}

// Used when no model is available, for example after something is changed in the demo.
const plainAsk = (open) => `Hi, please check my ${now.bill.online ? 'order' : 'bill'} from ${now.bill.shop}. ${open.map((f) => f.ask).join(' ')} Thank you.`;

async function copy(words) {
  try { await navigator.clipboard.writeText(words); toast('Copied.'); }
  catch {
    const t = h('textarea', { class: 'sr' });
    t.value = words;
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    toast(ok ? 'Copied.' : 'This browser blocked copying. Press and hold the words to copy them.');
  }
}
async function share(words) {
  if (navigator.share) {
    try { return await navigator.share({ text: words }); } catch (err) { if (err.name === 'AbortError') return; }
  }
  open(`https://wa.me/?text=${encodeURIComponent(words)}`, '_blank', 'noopener');
}

// ---- Questions ------------------------------------------------------------------------------
const FAQ = {
  'What if they say no?': () => 'Stay calm and ask for the manager. Ask them to note on the bill that you disagree, keep a photo of it, and pay the part you agree with if they allow that. Then you can complain to your local consumer body with proof.',
  'How is this total made up?': () => {
    const b = now.bill;
    return `The items come to ${money(now.itemsTotal)}.${b.charges.length ? ` Then ${b.charges.map((c) => `${c.name} ${money(c.amount)}`).join(', ')}.` : ''} The bill asks for ${money(b.total ?? now.itemsTotal)}.`;
  },
  'What should I check myself?': () => 'Compare each price with the menu or shelf, and count the items. I can only see what is printed on the bill, not what you ordered or what the menu said.',
};

function askBox() {
  const out = h('div', { 'aria-live': 'polite' });
  const field = h('input', { type: 'text', 'aria-label': 'Your question', placeholder: 'Type a question', maxlength: 400, enterkeyhint: 'send' });
  const mic = h('button', { class: 'mic', type: 'button', html: MIC, 'aria-label': 'Ask by voice', 'aria-pressed': 'false' });
  const reply = (q, text, code, aloud) => {
    const play = h('button', { class: 'quiet' }, 'Say it aloud');
    play.onclick = () => talk(play, text, code, () => voice(text, code));
    out.replaceChildren(h('div', { class: 'answer' }, h('em', {}, q), h('p', { lang: code, dir: dir(code) }, text), play));
    if (aloud) play.click();
  };
  const send = async (question, clip) => {
    if (!live) return toast('Your own questions need the live app with a Sarvam key. The ready-made ones work here.');
    const mine = job, l = lang, form = new FormData();
    form.set('language', l);
    form.set('bill', JSON.stringify(now.bill));
    form.set('findings', now.flags.map((f) => `${f.title}: ${f.why} (${money(f.amount)})`).join('\n') || 'Nothing looked wrong.');
    if (clip) form.set('audio', clip, 'question'); else form.set('question', question);
    out.replaceChildren(h('p', { class: 'answer' }, 'Looking at the bill'));
    try {
      const data = await api('ask', form);
      if (mine === job) { field.value = ''; reply(data.question, data.answer, l, Boolean(clip)); }
    } catch (err) { if (mine === job) out.replaceChildren(h('p', { class: 'answer' }, err.message)); }
  };
  const finishMic = async () => {
    const end = stopMic;
    stopMic = null;
    mic.setAttribute('aria-pressed', 'false');
    mic.setAttribute('aria-label', 'Ask by voice');
    field.placeholder = 'Type a question';
    try { send('', await end()); } catch (err) { toast(micProblem(err)); }
  };
  mic.onclick = async () => {
    if (stopMic) return finishMic();
    if (!live) return toast('Voice questions need the live app with a Sarvam key. The ready-made ones work here.');
    hush();
    mic.disabled = true;
    try {
      stopMic = await record({ onLevel: (v) => mic.style.setProperty('--loud', v), onLimit: finishMic });
      mic.setAttribute('aria-pressed', 'true');
      mic.setAttribute('aria-label', 'Stop and ask');
      field.placeholder = 'Listening. Tap again when done';
    } catch (err) { toast(micProblem(err)); }
    mic.disabled = false;
  };
  return h('section', { class: 'ask' }, h('h3', {}, 'Ask about this bill'),
    h('div', { class: 'chips' }, ...Object.entries(FAQ).map(([q, a]) => h('button', { onclick: () => (live && lang !== 'en' ? send(q) : reply(q, a(), 'en', false)) }, q))),
    h('form', { onsubmit: (e) => { e.preventDefault(); field.value.trim() ? send(field.value.trim()) : nudge(field, 'Type your question first.'); } }, field, h('button', { class: 'plate' }, 'Ask'), mic), out, h('button', { class: 'quiet chat-link', onclick: () => openTalk('pen') }, 'Chat with the pen'));
}

// ---- Refunds, sharing and splitting ---------------------------------------------------------
function payLine(off, full) {
  const el = now.payLine ||= h('div', { class: 'pay-line' }, h('span', {}, 'Amount to pay'), h('s', { 'data-raw': true }), h('b', { 'data-raw': true, 'aria-live': 'polite' }));
  el.children[1].textContent = off > 0 ? money(full) : '';
  roll(el.children[2], money(price()));
  return el;
}
function doneBox() {
  const total = toAsk(now.flags) + taxOnTop(now.flags), { online } = now.bill;
  const again = h('button', { class: 'quiet', onclick: goHome }, 'Check another bill');
  if (now.stage === 'before') {
    const off = kept(), full = now.bill.total ?? now.itemsTotal, canCompare = online && !rival;
    if (now.more) now.more.replaceChildren(...[canCompare ? h('button', { class: 'plate white', onclick: findRival }, 'Compare another app') : null, again].filter(Boolean));
    return h('section', { class: 'done-box pay-box' }, payLine(off, full),
      off > 0 ? h('button', { class: 'plate', onclick: () => settle(off, 'kept') }, `Keep ${tidy(off)}`) : h('button', { class: 'plate white', onclick: () => settle(0, 'kept') }, 'Pay as it is'));
  }
  return h('section', { class: 'done-box' }, h('h3', {}, total > 0 ? (online ? 'Did they refund it?' : 'Did they fix it?') : 'Paying with friends?'),
    h('div', { class: 'row-buttons' }, ...(total > 0
      ? [h('button', { class: 'plate', onclick: () => settle(total) }, online ? 'Yes, refunded' : 'Yes, they fixed it'), h('button', { class: 'plate white', onclick: () => asked(total) }, 'I’ve asked, remind me'), h('button', { class: 'plate white', onclick: () => settle(0) }, 'Not this time')]
      : [h('button', { class: 'plate', onclick: () => settle(0) }, 'Split it')]), again));
}

const REMIND_DAYS = 5;
function asked(amount) {
  spike.put({ id: now.id, at: Date.now(), bill: now.bill, sample: now.sample, changed: now.changed, saved: 0, stage: 'paid', gone: now.flags.filter((f) => f.amount > 0 && !f.fine).map((f) => f.ref), asked: { amount: cents(amount), at: Date.now(), due: Date.now() + REMIND_DAYS * 864e5 } });
  count();
  openSpike(now.id);
  watchLimit(now.bill.currency);
}

function settle(saved, how = 'back') {
  const mine = job, { bill } = now;
  hush();
  saved = cents(saved);
  const full = bill.total ?? now.itemsTotal, due = cents(full - saved);
  const mineKept = how === 'kept', open = mineKept ? ticked() : now.flags.filter((f) => f.amount > 0 && !f.fine);
  const lines = corrected(bill, open, saved > 0);
  const party = now.party ||= { people: ['You'], byItem: false, eaters: bill.items.map(() => []), named: false };
  spike.put({ id: now.id, at: Date.now(), bill, sample: now.sample, changed: now.changed, saved, how, stage: mineKept ? 'before' : 'paid', gone: saved > 0 ? open.map((f) => f.ref) : [] });
  rival = null;
  count();
  watchLimit(bill.currency);
  $('paper').querySelectorAll('.line').forEach((l) => l.classList.toggle('struck', saved > 0 && open.some((f) => f.ref === l.dataset.ref)));

  const canvas = h('canvas', { role: 'img' }), peopleBox = h('div', { class: 'people' }), modeBox = h('div'), sharesBox = h('div');
  const shares = () => split({ total: due, items: lines, eaters: party.byItem ? party.eaters : [], people: party.people.length, digits: digits(bill.currency) });
  const blurb = () => {
    const n = party.people.length, each = shares(), even = !party.byItem;
    const foot = n > 1 ? (even ? `Split ${n} ways, ${money(each[0])} each` : `Split ${n} ways by what we had`) : 'Check yours before you pay';
    return saved > 0 ? { top: mineKept ? (n > 1 ? 'We saved' : 'I saved') : n > 1 ? 'We got back' : 'I got back', big: tidy(saved), foot } : { top: n > 1 ? 'Splitting' : 'Checked', big: tidy(due), foot };
  };
  const paintCard = () => {
    const words = blurb(), worst = (saved > 0 ? open : now.flags.filter((f) => f.amount > 0)).slice().sort((a, b) => b.amount - a.amount).slice(0, 3);
    const nameOf = (f) => { const [k, i] = f.ref.split(':'); return k === 'item' ? bill.items[i].name : k === 'charge' ? bill.charges[i].name : k === 'total' ? 'Added up wrong' : 'Subtotal'; };
    canvas.setAttribute('aria-label', `Card: ${words.top} ${words.big}. ${words.foot}.`);
    return drawCard(canvas, { ...words, shop: party.named ? bill.shop : bill.online ? 'My online order' : 'My bill', lines: saved > 0 ? worst.map((f) => ({ name: nameOf(f), amount: money(f.amount) })) : [] });
  };
  const words = () => { const b = blurb(); return `${b.top} ${b.big}${saved > 0 ? ' after checking the bill with Red Pen' : ''}. ${b.foot}.`; };
  const blob = async () => { await paintCard(); return new Promise((ok) => canvas.toBlob(ok, 'image/png')); };
  const save = async () => {
    const url = URL.createObjectURL(await blob()), a = h('a', { href: url, download: 'red-pen-card.png' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Card saved.');
  };
  const send = async () => {
    const file = new File([await blob()], 'red-pen-card.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { return await navigator.share({ files: [file], text: words() }); } catch (err) { if (err.name === 'AbortError') return; }
    }
    await save();
    toast('This browser can’t send pictures directly, so the card is in your downloads.');
  };

  const paintPeople = () => {
    const name = h('input', { type: 'text', maxlength: 24, placeholder: 'Add a friend', 'aria-label': 'Friend’s name', enterkeyhint: 'done' });
    peopleBox.replaceChildren(...party.people.map((p, i) => h('span', { class: `person${i ? '' : ' me'}` }, p, i ? h('button', { type: 'button', 'aria-label': `Remove ${p}`, onclick: () => {
      party.people.splice(i, 1);
      party.eaters = party.eaters.map((e) => e.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
      paintSplit();
    } }, '×') : null)),
    h('form', { class: 'add-person', onsubmit: (e) => {
      e.preventDefault();
      const v = name.value.trim();
      if (!v) return nudge(name, 'Type a name first.');
      if (party.people.length >= 12) return toast('Up to 12 people.', true);
      party.people.push(v);
      paintSplit();
      peopleBox.querySelector('input').focus();
    } }, name, h('button', { class: 'plate small' }, 'Add')));
  };
  const paintSplit = () => {
    paintPeople();
    const many = party.people.length > 1;
    modeBox.replaceChildren(...(!many ? [] : [
      h('div', { class: 'switch', role: 'group', 'aria-label': 'How to split' }, ...[[false, 'Evenly'], [true, 'By what we had']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(party.byItem === v), onclick: () => { party.byItem = v; paintSplit(); } }, t))),
      party.byItem ? h('ul', { class: 'who' }, ...bill.items.map((it, n) => (lines[n] > 0 ? h('li', {}, h('span', {}, it.name), ...party.people.map((p, i) => h('button', { type: 'button', 'aria-pressed': String(party.eaters[n].includes(i)), onclick: () => {
        const e = party.eaters[n];
        party.eaters[n] = e.includes(i) ? e.filter((x) => x !== i) : [...e, i];
        paintSplit();
      } }, p))) : null))) : null,
      party.byItem ? h('p', { class: 'fine', style: 'margin:0 0 14px' }, 'Nobody picked means everybody shares it. Fees and tax follow what each person had.') : null].filter(Boolean)));
    const each = shares();
    sharesBox.replaceChildren(h('ul', { class: 'shares' }, ...party.people.map((p, i) => h('li', {}, h('b', {}, p), h('span', { class: 'num' }, money(each[i])),
      i ? h('button', { class: 'plate small', 'aria-label': `Send ${p} their share`, onclick: () => share(`Hi ${p}, your share of ${bill.shop} is ${money(each[i])}.${saved > 0 ? ` That’s after ${mineKept ? `taking ${money(saved)} off` : `getting ${money(saved)} back`}.` : ''}${payWords(bill.currency, each[i])}`) }, 'Send') : null,
      i && payTo(bill.currency).ready && each[i] > 0 ? h('button', { class: 'plate small', 'aria-label': `QR code for ${p}`, onclick: () => showQr(p, each[i], bill.currency, bill.shop) }, 'QR') : null))),
      many ? payBox(bill.currency, paintSplit) : '');
    paintCard();
  };

  const named = h('input', { type: 'checkbox' });
  named.checked = party.named;
  named.onchange = () => { party.named = named.checked; paintCard(); };
  const head = h('div', {}, saved > 0 ? h('div', { class: 'stamp' }, mineKept ? 'Saved' : 'Refunded') : null, h('h2', {}, saved > 0 ? (mineKept ? `You kept ${money(saved)}.` : `You got ${money(saved)} back.`) : `${money(due)} to pay`), saved > 0 ? verdict(mineKept ? 'kept' : 'refunded') : null);
  $('side').replaceChildren(h('section', { class: 'settle' }, head,
    h('div', { class: 'card-row' }, canvas, h('div', {},
      h('div', { class: 'row-buttons' }, h('button', { class: 'plate', onclick: send }, 'Send the card'), h('button', { class: 'plate white', onclick: save }, 'Save it')),
      h('label', { class: 'tick' }, named, bill.online ? 'Show the company’s name' : 'Show the shop’s name'))),
    h('h3', {}, 'Split it'), peopleBox, modeBox, sharesBox,
    h('div', { class: 'row-buttons' }, h('button', { class: 'plate', onclick: () => openSpike(now.id) }, saved > 0 ? 'Add it to my savings' : 'See my savings'), h('button', { class: 'quiet', onclick: () => { now.party = party; result(job, mineKept); } }, 'Back to the bill'), h('button', { class: 'quiet', onclick: goHome }, 'Check another'))));
  paintSplit();
  $('side').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
  if (saved > 0) { setTimeout(() => mine === job && confetti(head), 260); tell(mineKept ? `You kept ${money(saved)}. That’s how it’s done.` : `You got ${money(saved)} back. That’s how it’s done.`); }
}
const smallPrint = () => h('p', { class: 'fine' }, `${live ? '' : 'You’re in the demo. Pasted bills are read on your device, and the voice is your device’s own. '}${live ? 'Voices are AI-generated. ' : ''}Red Pen can misread a bill, so compare before you send anything. It isn’t legal advice.`);

const count = () => { $('spikeCount').textContent = savedWords(); };

/** One line in the savings drawer that leads to the subscriptions. */
function subsLine() {
  const all = Object.entries(subTotals(subscriptions()));
  return h('section', { class: 'subs-line' }, h('h3', {}, 'Subscriptions and budget'), h('p', {}, all.length ? `${new Intl.ListFormat('en').format(all.map(([c, t]) => money(t.year, c)))} a year goes to apps.` : 'See what your apps cost in a year.'),
    h('button', { class: 'plate small', type: 'button', onclick: () => { $('spike').close(); openSubs(true); } }, 'Open them'));
}

function openSpike(fresh) {
  const list = spike.all();
  $('spikeBody').replaceChildren(
    h('h2', {}, 'My savings'), savedHead(), goalBox(() => openSpike()), planBox(subscriptions()), weeklyBox(), subsLine(), leakBox() || '',
    budgetBox(() => openSpike()), list.length ? h('h3', {}, 'My bills') : '', ...((open) => (open.length ? [h('p', { class: 'limit-line over' }, `${toAskWords(open)} is still worth asking about.`)] : []))(list.filter((b) => b.found > 0 && !b.saved && !b.asked)),
    h('div', { class: 'stack' }, ...list.map((b, i) => h('div', { class: `slip${b.id === fresh ? ' new' : ''}`, style: `--r:${[-2, 1.4, -0.8, 2.1, -1.5][i % 5]}deg` },
      h('b', {}, b.bill.shop), h('span', {}, money(b.bill.total ?? 0, b.bill.currency)),
      h('div', {}, h('button', { 'aria-label': `Open ${b.bill.shop}`, onclick: () => { $('spike').close(); start({ ...b, again: true, stage: b.stage || 'paid', bill: structuredClone(b.bill) }); } }, 'Open'),
        h('span', {}, b.saved > 0 || b.better > 0 ? (b.how === 'kept' ? `${money((b.saved || 0) + (b.better || 0), b.bill.currency)} kept` : `${money(b.saved, b.bill.currency)} back`) : b.asked ? `Waiting for ${money(b.asked.amount, b.bill.currency)}` : b.found > 0 ? `${money(b.found, b.bill.currency)} to ask about` : ''),
        b.asked && !b.saved ? h('button', { onclick: () => { spike.put({ ...b, saved: b.asked.amount, how: 'back', asked: null }); count(); openSpike(); } }, 'It arrived') : null,
        b.asked && !b.saved ? h('button', { onclick: () => calendar(b) }, 'Calendar') : null,
        h('button', { 'aria-label': `Remove ${b.bill.shop}`, onclick: () => { spike.pull(b.id); count(); openSpike(); } }, 'Remove'))))),
    list.length ? h('button', { class: 'quiet', onclick: exportBills }, 'Download as a spreadsheet') : '');
  if (!$('spike').open) $('spike').showModal();
}

// ---- Starting -------------------------------------------------------------------------------
async function start({ id, bill, sample = null, photo = null, changed = false, stage: when = stage, again = false }) {
  const mine = ++job;
  $('rivalNote').hidden = true;
  hush();
  stop();
  now = { id, bill, sample, photo, changed, stage: when, words: {}, says: {}, flags: [], party: null };
  await ready;
  if (mine !== job) return;
  if (sample) newSlip(live ? 'sample' : 'demo'); else if (again) newSlip('again');
  $('photoClip').hidden = !photo;
  $('window').parentElement.classList.toggle('has-photo', Boolean(photo));
  if (photo) document.querySelectorAll('#photoClip img,#photoView img').forEach((i) => { i.src = photo; });
  drawBill();
  $('window').classList.remove('done');
  $('paper').style.visibility = 'hidden';
  $('side').replaceChildren(h('p', { class: 'wait' }, 'Going through it line by line'));
  const wasHome = document.body.dataset.view === 'home';
  view('counter');
  if (!wasHome) scrollTo(0, 0);
  await wait(wasHome ? 420 : 60);
  if (mine !== job) return;
  $('paper').style.visibility = '';
  await printBill(mine);
  if (mine === job) result(mine);
}

const picture = async (file) => (file.type === 'application/pdf' ? shrink(await (await import('./pdf.js')).pdfToCanvas(file), 2600) : shrink(await createImageBitmap(file, { imageOrientation: 'from-image' })));
async function extract(file, words, photo) {
  // PDFs go to Document AI for their text. If that fails, the picture of the page is read instead.
  if (file?.type === 'application/pdf' && file.size < 3.9e6) words = await fetch(`api/pdf?language=${INDIAN.includes(lang) ? lang : 'en'}`, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file }).then((r) => { env.work('pdf', r.headers.get('X-Work')); return r.ok ? r.json() : null; }).then((d) => d?.text || null).catch(() => null);
  return (await api('read', words ? { text: words } : { image: photo })).bill;
}

// ---- A pile of bills, read in the background ------------------------------------------------
const pile = { files: [], done: 0, bad: [], ids: [], busy: 0, total: 0 };
async function readMany(files) {
  const good = files.filter((f) => f.type.startsWith('image/') || f.type === 'application/pdf');
  await ready;
  if (!live) return toast('Checking your own bills needs the live app with a Sarvam key. Try one of the samples.');
  if (!good.length) return toast('Use screenshots, photos or PDFs.', true);
  if (good.length > 20) toast('I’ll take the first 20. Add the rest when these are done.');
  if (!pile.busy && !pile.files.length) Object.assign(pile, { done: 0, bad: [], ids: [], total: 0 });
  pile.files.push(...good.slice(0, 20));
  pile.total += Math.min(20, good.length);
  if (globalThis.Notification?.permission === 'default') Notification.requestPermission().catch(() => {});
  paintPile();
  while (pile.busy < 2 && pile.files.length) { pile.busy++; nextInPile(); }
}
async function nextInPile() {
  for (let file; (file = pile.files.shift());) {
    try {
      const bill = await extract(file, null, await picture(file)), id = `b${Date.now()}-${pile.done}`;
      if (!ALL_COUNTRIES.includes(bill.country)) bill.country = env.country;
      const { flags } = check(bill, (n) => money(n, bill.currency));
      spike.put({ id, at: Date.now(), bill, sample: null, saved: 0, stage: 'paid', found: roundTo(toAsk(flags) + taxOnTop(flags), digits(bill.currency)) });
      pile.ids.push(id);
    } catch (err) { console.error(file.name, err); pile.bad.push(file.name); }
    pile.done++;
    paintPile();
    if ($('spike').open) openSpike();
  }
  if (--pile.busy) return;
  $('pile').hidden = true;
  count();
  const read = spike.all().filter((b) => pile.ids.includes(b.id)), hits = read.filter((b) => b.found > 0);
  alertUser(`${read.length} of ${pile.total} bills read.`, hits.length ? `${toAskWords(hits)} worth asking about in ${hits.length} of them.` : read.length ? 'Nothing to dispute in them.' : 'Try clearer pictures.');
  if (pile.bad.length) setTimeout(() => toast(`I couldn’t read ${new Intl.ListFormat('en').format(pile.bad.slice(0, 3))}.`, true), 5700);
  if (read.length && !document.querySelector('dialog[open]')) openSpike(read[0].id);
}
function paintPile() {
  $('pile').hidden = false;
  $('pile').style.setProperty('--w', pile.done / pile.total);
  $('pileWords').textContent = `Reading bill ${Math.min(pile.total, pile.done + 1)} of ${pile.total}. Carry on, I’ll tell you when it’s done.`;
}
/** Adds up what is worth asking about, per currency. */
function toAskWords(bills) {
  const sums = {};
  for (const b of bills) sums[b.bill.currency] = roundTo((sums[b.bill.currency] || 0) + b.found, 3);
  return new Intl.ListFormat('en').format(Object.entries(sums).map(([c, n]) => money(n, c)));
}

async function readBill(source) {
  if (!source) return;
  const file = source instanceof Blob ? source : null, isPdf = file?.type === 'application/pdf';
  if (file && !isPdf && !file.type.startsWith('image/')) return toast('Use a screenshot, photo or PDF. For anything else, paste the text.', true);
  await ready;
  if (!live && file) { openText(); return toast('Reading photos and PDFs needs a Sarvam key on this site. Paste the text and I’ll check it right here.'); }
  if (!live) return readHere(source);
  const mine = ++job;
  hush();
  newSlip('own');
  let photo = null, words = file ? null : source;
  if (file) {
    try { photo = await picture(file); } catch { return toast('That file could not be opened. Try a screenshot instead.', true); }
  }
  if (mine !== job) return;
  stop();
  // The person's own bill lies on the counter while it is read.
  $('paper').classList.add('preview');
  $('paper').style.visibility = '';
  $('paper').replaceChildren(photo ? h('img', { src: photo, alt: 'The bill being read' }) : h('pre', {}, words.slice(0, 1500)));
  $('photoClip').hidden = true;
  if (photo) document.querySelectorAll('#photoClip img,#photoView img').forEach((i) => { i.src = photo; });
  $('window').classList.remove('done');
  $('printer').classList.remove('away');
  $('printer').classList.add('busy');
  $('editHint').hidden = true;
  const who = isPdf ? ['Reading the PDF', 'Document AI and Sarvam 105B'] : words ? ['Reading the text', 'Sarvam 105B'] : ['Reading the picture', 'Token Factory'];
  $('side').replaceChildren(h('h2', {}, 'Reading your bill'), h('ol', { class: 'reading-steps' }, ...[who, ['Sorting the charges', 'Sarvam Prism'], ['Checking every sum', 'Plain code']].map(([what, by], i) => h('li', { class: i ? null : 'now' }, h('span', {}, what), h('small', {}, by)))));
  if (innerWidth <= 900) scrollTo(0, 0);
  view('counter');
  try {
    const bill = await extract(file, words, photo);
    if (mine === job) start({ id: `b${Date.now()}`, bill, photo });
  } catch (err) {
    if (mine !== job) return;
    // Sarvam is busy, out of credits, offline or found nothing. Pasted text can still be read here.
    if (words && readHere(words, true)) return;
    $('printer').classList.remove('busy');
    $('paper').classList.remove('preview');
    $('side').replaceChildren(h('div', { class: 'shake' }, h('h2', {}, 'That didn’t work'), h('p', { class: 'extra' }, err.message),
      h('div', { class: 'row-buttons' }, h('button', { class: 'plate', onclick: openAdd }, 'Try another way'), h('button', { class: 'plate white', onclick: () => openText() }, 'Paste the text'), h('button', { class: 'quiet', onclick: goHome }, 'Go back'))));
  }
}

/** Reads pasted text on this device, in plain code. Returns false when it finds no prices. */
function readHere(words, quietly) {
  const bill = scan(words, env.country);
  if (!bill) { if (!quietly) { openText(words); toast('I couldn’t find any prices in that. Put each item on its own line, with its price at the end.', true); } return false; }
  newSlip('device');
  start({ id: `b${Date.now()}`, bill });
  return true;
}

function openText(text = '') {
  if ($('add').open) $('add').close();
  $('textForm').elements.text.value = text;
  $('textBox').returnValue = '';
  $('textBox').showModal();
}

function shrink(img, max = 1600) {
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = h('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

// ---- Wiring ---------------------------------------------------------------------------------
const engraving = rosette($('rosette'));
$('home').onclick = () => {
  if (document.body.dataset.view !== 'home') return goHome();
  $('shutter').scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
  engraving.turn();
  greetAgain();
};
// ---- Adding a bill: drop, choose, photograph, paste, type or say it -------------------------
let eye = null;
function closeEye() { eye?.getTracks().forEach((track) => track.stop()); eye = null; $('camera').hidden = true; $('addWays').hidden = false; }
function openAdd() { closeEye(); if (!$('add').open) $('add').showModal(); }
const take = (files) => { if (!files.length) return; $('add').close(); files.length > 1 ? readMany(files) : readBill(files[0]); };
$('shoot').onclick = openAdd;
$('add').addEventListener('close', closeEye);
$('slot').onclick = () => $('file').click();
$('snap').onclick = async () => {
  // Phones have a better camera screen of their own.
  if (matchMedia('(pointer: coarse)').matches || !navigator.mediaDevices?.getUserMedia) return $('cam').click();
  $('snap').disabled = true;
  try {
    eye = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } });
    $('eye').srcObject = eye;
    $('addWays').hidden = true;
    $('camera').hidden = false;
    await $('eye').play();
  } catch (err) { closeEye(); toast(err.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in the address bar, or choose a photo.' : 'No camera found. Choose a photo instead.', true); }
  $('snap').disabled = false;
};
$('noCamera').onclick = closeEye;
$('shutterButton').onclick = () => {
  const video = $('eye'), c = h('canvas', { width: video.videoWidth, height: video.videoHeight });
  if (!video.videoWidth) return toast('The camera is still starting. Try again.');
  c.getContext('2d').drawImage(video, 0, 0);
  c.toBlob((photo) => take([photo]), 'image/jpeg', 0.92);
};
$('clip').onclick = async () => {
  try {
    for (const item of await navigator.clipboard.read()) {
      const kind = item.types.find((x) => x.startsWith('image/'));
      if (kind) return take([await item.getType(kind)]);
      if (item.types.includes('text/plain')) { const words = (await (await item.getType('text/plain')).text()).trim(); if (words) { $('add').close(); return openText(words.slice(0, 9000)); } }
    }
    toast('There is no picture or text to paste. Copy a bill first.', true);
  } catch { toast('This browser won’t let me look. Press Ctrl and V instead.', true); }
};
$('typeIt').onclick = () => { $('add').close(); openText(); };
$('tellIt').onclick = () => { $('add').close(); openText(); $('sayBill').click(); };
$('cam').onchange = (e) => { const files = [...e.target.files]; e.target.value = ''; take(files); };
$('file').onchange = (e) => { const files = [...e.target.files]; e.target.value = ''; take(files); };
$('pasteText').onclick = () => openText();
$('textBox').onclose = () => {
  if (stopNote) { stopNote().catch(() => {}); stopNote = null; $('sayBill').textContent = 'Say it instead'; }
  const text = $('textForm').elements.text.value.trim();
  if ($('textBox').returnValue === 'go') text ? readBill(text) : toast('There was no text to check.', true);
};
let stopNote = null;
const noteDone = async () => {
  const end = stopNote, button = $('sayBill'), field = $('textForm').elements.text;
  stopNote = null;
  button.textContent = 'Writing it down';
  button.disabled = true;
  try {
    const clip = await end();
    const res = await fetch('api/dictate', { method: 'POST', headers: { 'Content-Type': clip.type }, body: clip });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'The server did not answer. Try again.');
    env.work('dictate', res.headers.get('X-Work'));
    field.value = `${field.value}${field.value ? '\n' : ''}${data.text}`;
  } catch (err) { toast(micProblem(err), true); }
  button.textContent = 'Say it instead';
  button.disabled = false;
};
$('sayBill').onclick = async () => {
  if (stopNote) return noteDone();
  if (!live) return toast('Saying a bill needs the live app with a Sarvam key. Try one of the samples.');
  hush();
  try {
    stopNote = await record({ onLevel: (v) => $('sayBill').style.setProperty('box-shadow', `inset 0 0 0 1px var(--edge), 0 0 0 ${v * 14}px rgba(196,18,47,.25)`), onLimit: noteDone });
    $('sayBill').textContent = 'Stop, that’s all';
  } catch (err) { toast(micProblem(err), true); }
};
$('stage').querySelectorAll('button').forEach((b) => { b.onclick = () => setStage(b.dataset.stage); });
$('openSpike').onclick = () => { openSpike(); const total = savedWords(); tell(total ? `You’ve saved ${total} so far. Keep going.` : 'Nothing saved yet. Show me a bill and we’ll start.', 'spike'); };
$('photoClip').onclick = () => $('photoView').showModal();
const openSample = (id) => start({ id: `sample-${id}`, sample: id, bill: structuredClone(SAMPLES[id].bill) });
everyday($('everyday'), openSample, () => openSubs(true));
$('openSubs').onclick = () => { openSubs(true); };
const place = worldPicker((what) => {
  if (what === 'country') { if ($('spike').open) openSpike(); if (now?.ui && $('side').contains(now.ui.list)) totals(); return; }
  lang = env.lang;
  hush();
  setLanguage(lang);
  talkLanguageChanged();
  greetAgain();
  if (now?.ui && $('side').contains(now.ui.list)) { drawFlags(now.ui.list); fillSay(now.ui.say); }
  if (!live && lang !== 'en') toast('Switching the whole page needs the live app with a Sarvam key. The demo has messages in हिन्दी, Español and Français.');
});
setupReader();
/** What the chat can do on the site when somebody asks for it. */
const ACTIONS = {
  language: (code) => place('lang', code),
  savings: () => openSpike(),
  subscriptions: () => openSubs(),
  sample: (which) => openSample(SAMPLES[which] ? which : 'mumbai'),
  add_bill: () => openAdd(),
  read_aloud: () => (now?.flags && document.body.dataset.view === 'counter' ? readBillAloud() : toast('Open a bill first, then I can read it out.')),
};
setupTalk({ act: (name, value) => ACTIONS[name]?.(value), voiceOn, hush, voice, talk, limits, current: () => (document.body.dataset.view === 'counter' && now?.flags ? now : null) });
ready.then(() => { if (lang !== 'en') setLanguage(lang); lateRefunds(); renewalsSoon(); setupGuide(); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dropping'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('dropping'); take([...e.dataTransfer.files]); });
addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])][0]; if (f) return take([f]);
  const text = e.clipboardData?.getData('text/plain')?.trim();
  if (text?.length > 20 && document.body.dataset.view === 'home' && !e.target.closest?.('input,textarea')) openText(text.slice(0, 9000));
});
mountPen($('shutter'), $('pen3d'), $('inkLayer'), () => $('shutter').querySelector('.ring')).then((pen) => {
  bigPen = pen;
  bigPen.awake(document.body.dataset.view === 'home');
}).catch(() => { $('pen3d').hidden = true; });
let resized;
addEventListener('resize', () => {
  clearTimeout(resized);
  const w = innerWidth;
  resized = setTimeout(() => {
    if (w === resizeAt || !document.querySelector('.marks')) return;
    resizeAt = w;
    mark($('paper'), now.flags.map((f) => $('paper').querySelector(`[data-ref="${f.ref}"]`)));
  }, 250);
});
let resizeAt = innerWidth;
count();
