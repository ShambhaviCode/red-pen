import { check, toAsk, taxOnTop, COUNTRIES } from './check.js';
import { split, corrected } from './split.js';
import { drawCard, confetti } from './card.js';
import { SAMPLES } from './samples.js';
import { mark, clear, stop } from './pen.js';
import { terrazzo } from './terrazzo.js';
import { record, micProblem, say, hush } from './voice.js';
import * as spike from './spike.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((r) => setTimeout(r, still.matches ? 0 : ms));

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v; // fixed markup only, never text from a bill
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}

// ---- Languages ------------------------------------------------------------------------------
const LANGS = { en: 'English', hi: 'हिन्दी', bn: 'বাংলা', ta: 'தமிழ்', te: 'తెలుగు', mr: 'मराठी', gu: 'ગુજરાતી', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', pa: 'ਪੰਜਾਬੀ', od: 'ଓଡ଼ିଆ', ur: 'اردو', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', it: 'Italiano', nl: 'Nederlands', tr: 'Türkçe', ar: 'العربية', id: 'Bahasa Indonesia', vi: 'Tiếng Việt', th: 'ไทย', ja: '日本語', ko: '한국어', zh: '中文' };
const RTL = new Set(['ar', 'ur']);
const dir = (l) => (RTL.has(l) ? 'rtl' : 'ltr');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage is off */ } } };
let lang = store.get('redpen.lang') || navigator.language?.slice(0, 2);
if (!(lang in LANGS)) lang = 'en';
$('lang').append(...Object.entries(LANGS).map(([v, name]) => h('option', { value: v }, name)));
$('lang').value = lang;

// ---- Server ---------------------------------------------------------------------------------
let live = false, moods = false;
const ready = fetch('api/health').then((r) => r.json()).then((d) => { live = Boolean(d.ready); moods = Boolean(d.moods); }).catch(() => {});

async function api(path, payload) {
  let res;
  try {
    res = await fetch(`api/${path}`, payload instanceof FormData ? { method: 'POST', body: payload } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  } catch { throw new Error('No connection. Check your internet, then try again.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The server did not answer. Try again.');
  return data;
}

let toastTimer;
function toast(message, problem = false) {
  const t = $('toast');
  t.textContent = message;
  // Inside an open dialog the page behind can't be seen, so the message goes on top of it.
  (document.querySelector('dialog[open]') || document.body).append(t);
  t.classList.add('on');
  if (problem) t.animate([{ marginLeft: '0' }, { marginLeft: '-18px' }, { marginLeft: '16px' }, { marginLeft: '-10px' }, { marginLeft: '0' }], { duration: still.matches ? 0 : 320, delay: 160 });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 5200);
}

// Words settle in one after another, like ink drying.
function reveal(el, text) {
  if (still.matches) return void (el.textContent = text);
  el.replaceChildren(...text.split(/(\s+)/).map((w, i) => (w.trim() ? h('span', { class: 'word', style: `--i:${Math.min(i / 2, 44)}` }, w) : w)));
}

// ---- State ----------------------------------------------------------------------------------
let job = 0;          // goes up whenever a new bill starts, so late answers are dropped
let now = null;       // { id, bill, sample, photo, flags, extraTax, words: {}, says: {} }
let stopMic = null;
let pen3d = null;
const region = new Intl.DisplayNames('en', { type: 'region' });
const grainEl = h('div', { class: 'grain', 'aria-hidden': 'true' });
let grained = false;

const money = (n, cur = now.bill.currency) => {
  try { return new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en', { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' }).format(n); } catch { return `${cur} ${n.toFixed(2)}`; }
};

// Whole amounts read better without the zeros: ₹295, but £9.13.
const tidy = (n) => (Number.isInteger(n) ? money(n).replace(/[.,]00(?=\D*$)/, '') : money(n));

function view(name) {
  if (document.body.dataset.view === name) return;
  document.body.dataset.view = name;
  const home = name === 'home';
  $('counter').inert = home;
  $('shutter').inert = !home;
  pen3d?.awake(home);
  $('shutter').classList.remove('rattle');
  void $('shutter').offsetWidth;
  $('shutter').classList.add('rattle');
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
  const { bill, sample } = now;
  const row = (ref, name, detail, amount, cls = '') => h('button', { class: `line ${cls}`, 'data-ref': ref, onclick: () => editLine(ref) },
    h('span', { class: 'n' }, name), h('span', { class: 'a' }, money(amount)), detail && h('small', {}, detail));
  const country = h('select', { class: 'country', 'aria-label': 'Country, for local rules', onchange: (e) => { bill.country = e.target.value; recheck(); } },
    h('option', { value: '' }, 'Another country'), ...COUNTRIES.map((c) => h('option', { value: c }, region.of(c))));
  country.value = COUNTRIES.includes(bill.country) ? bill.country : '';
  $('paper').replaceChildren(
    grainEl,
    h('header', {}, h('h2', {}, bill.shop), bill.date && h('span', { class: 'meta' }, bill.date), country),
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
  if (!grained) { grained = true; import('./grain.js').then(({ grain }) => grain(grainEl)).catch(() => {}); }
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
    await paper.animate(frames, { duration: Math.min(2600, 130 * stops.length), easing: 'linear' }).finished.catch(() => {});
  }
  if (mine !== job) return;
  $('printer').classList.remove('busy');
  $('printer').classList.add('away');
  win.classList.add('done');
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
    const num = (v) => { const n = Number(v.replace(/,/g, '')); return v.trim() && Number.isFinite(n) ? n : null; };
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
  Object.assign(now, { words: {}, says: {}, party: null });
  drawBill();
  result(++job);
}

// ---- Results --------------------------------------------------------------------------------
async function result(mine) {
  const found = check(now.bill, money);
  Object.assign(now, found);
  hush();
  if (!found.flags.length) {
    clear($('paper'));
    $('side').replaceChildren(
      h('div', { class: 'stamp' }, 'All good'),
      h('h2', {}, 'The sums are right.'),
      h('p', { class: 'extra' }, 'Nothing here looks out of place. I can’t see the price you were first shown, so check it matches.'),
      verdict('clean'), askBox(), doneBox(), smallPrint());
    return;
  }
  const ui = now.ui = { sum: h('div', { class: 'sum' }), head: h('h2'), extra: h('p', { class: 'extra' }), list: h('ol', { class: 'flags' }), say: h('section', { class: 'say' }), done: h('div') };
  ui.verdict = verdict('found');
  $('side').replaceChildren(ui.sum, ui.head, ui.extra, ui.verdict, ui.list, ui.say, askBox(), ui.done, smallPrint());
  drawFlags(ui.list);
  totals();
  fillSay(ui.say, mine);
  const total = toAsk(found.flags);
  const lines = found.flags.map((f) => $('paper').querySelector(`[data-ref="${f.ref}"]`));
  let shown = 0;
  if (!still.matches && total > 0) ui.sum.textContent = tidy(0);
  await mark($('paper'), lines, (i) => {
    if (mine !== job || found.flags.some((f) => f.fine)) return;
    const from = shown;
    shown += found.flags[i].amount;
    countUp(ui.sum, from, shown, mine);
  });
  if (mine === job && $('side').contains(ui.sum)) totals();
}

/** Everything that depends on which problems are still open. */
function totals() {
  const { ui, flags } = now, total = toAsk(flags), tax = taxOnTop(flags);
  ui.sum.hidden = !(total > 0);
  ui.sum.textContent = tidy(total);
  ui.head.textContent = total > 0 ? 'worth asking about' : flags.some((f) => f.fine) ? 'Nothing left to ask about' : 'Nothing to dispute, but worth knowing';
  ui.extra.hidden = !(total > 0 && tax >= 0.01);
  ui.extra.textContent = `Plus about ${money(tax)} of tax charged on top.`;
  ui.say.hidden = !(total > 0);
  ui.verdict.hidden = !(total > 0);
  ui.done.replaceChildren(doneBox());
  const marks = $('paper').querySelectorAll('.marks path'), nos = $('paper').querySelectorAll('.marks .no');
  flags.forEach((f, i) => { marks[i]?.classList.toggle('off', Boolean(f.fine)); nos[i]?.classList.toggle('off', Boolean(f.fine)); });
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
      fine.onclick = () => { f.fine = !f.fine; now.says = {}; paint(words, code); totals(); fillSay(now.ui.say); list.querySelectorAll('.fine-btn')[flags.filter((x, k) => k < i && x.amount > 0).length]?.focus(); };
      return h('li', { dir: dir(code), class: f.fine ? 'off' : null, onmouseenter: () => line.classList.add('lit'), onmouseleave: () => line.classList.remove('lit') },
        h('span', { class: 'no' }, String(i + 1)), h('b', {}, words?.[i * 2] || f.title), h('span', { class: 'amt' }, f.amount > 0 ? tidy(f.amount) : ''),
        h('p', {}, words?.[i * 2 + 1] || f.why),
        h('span', { class: 'src', lang: 'en', dir: 'ltr' }, f.url ? h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.rule) : '', f.url ? `. ${f.sure}.` : `${f.sure}.`),
        f.amount > 0 ? fine : null);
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

const BARS = '<span class="bars"><i></i><i></i><i></i></span>';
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
function voice(text, language, options = {}) {
  if (!live) return Promise.resolve(null);
  const key = JSON.stringify([text, language, options]);
  if (!clips.has(key)) clips.set(key, api('speak', { text, language, ...options }).then((d) => d.audio).catch((err) => { clips.delete(key); toast(`${err.message} Using this device’s voice.`); return null; }));
  return clips.get(key);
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
  if (!ok) toast(`This device has no ${LANGS[code]} voice. The words are on screen to show or copy.`);
}

/** The pen gives its opinion. moment is found, clean or refunded. */
function verdict(moment) {
  const box = h('div', { class: 'verdict' });
  const button = h('button', { class: 'plate white' }, h('span', { html: BARS, 'aria-hidden': 'true' }), 'Hear the pen’s verdict');
  let line = null;
  const write = async () => {
    const l = lang, open = now.flags.filter((f) => f.amount > 0 && !f.fine), key = `${moment} ${l} ${open.length}`;
    if (line?.key === key) return line;
    const own = moment === 'found' && now.sample && !now.changed && !now.flags.some((f) => f.fine) && SAMPLES[now.sample].verdict;
    const total = money(toAsk(now.flags) + taxOnTop(now.flags));
    const taped = own?.[l] && recorded[`${now.sample} verdict ${l}`];
    if (live && !taped) {
      const d = await api('verdict', { language: l, moment, amount: total, points: open.map((f) => `${f.title}. ${f.why}`) });
      return (line = { key, code: l, text: d.text, script: d.script });
    }
    const words = own?.[l] || own?.en || { found: `${total}? I had to circle that. Go on, send the message. I’ll wait.`, clean: 'Nothing. Not one mistake. I came all this way with a full cartridge, and the sums are perfect.', refunded: `They paid you back! ${total}. That’s the best thing I’ve ever drawn.` }[moment];
    return (line = { key, code: own?.[l] ? l : 'en', text: words, script: words, taped });
  };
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
  box.append(button);
  return box;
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
    const how = moods ? h('div', { class: 'moods', role: 'group', 'aria-label': 'How it sounds' }, h('span', {}, 'Rehearse it'), ...[['friendly', 'Friendly'], ['puzzled', 'Puzzled'], ['firm', 'Fed up']].map(([v, t]) => {
      const b = h('button', { type: 'button', 'aria-pressed': String(v === mood) }, t);
      b.onclick = () => { mood = v; how.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if (talking === play) hush(), talking = null, play.classList.remove('talking', 'loading'); play.click(); };
      return b;
    })) : null;
    const quote = h('blockquote', { lang: code, dir: dir(code) });
    reveal(quote, words);
    const buttons = [h('button', { class: 'plate', onclick: () => copy(words) }, 'Copy'), h('button', { class: 'plate', onclick: () => share(words) }, 'Send it')];
    box.replaceChildren(title, quote, h('div', { class: 'row-buttons' }, ...(online ? [...buttons, play] : [play, ...buttons])), ...(how ? [how] : []));
  };
  if (now.says[l]) return show(now.says[l], l);
  const prepared = now.sample && !now.changed && !now.flags.some((f) => f.fine) && SAMPLES[now.sample].say;
  if (!live || prepared?.[l]) {
    const code = prepared?.[l] ? l : 'en';
    show({ say: prepared?.[code] || plainAsk(open) }, code);
    if (code !== l) toast(prepared ? `${LANGS[l]} needs the live app with a Sarvam key. The demo has English, हिन्दी, Español and Français.` : 'In the demo, a changed message is in English only.');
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
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3"/></svg>';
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
    h('form', { onsubmit: (e) => { e.preventDefault(); field.value.trim() ? send(field.value.trim()) : field.focus(); } }, field, h('button', { class: 'plate' }, 'Ask'), mic), out);
}

// ---- Refunds, sharing and splitting ---------------------------------------------------------
function doneBox() {
  const total = toAsk(now.flags) + taxOnTop(now.flags), { online } = now.bill;
  const again = h('button', { class: 'quiet', onclick: goHome }, 'Check another bill');
  return h('section', { class: 'done-box' }, h('h3', {}, total > 0 ? (online ? 'Did they refund it?' : 'Did they fix it?') : 'Paying with friends?'),
    h('div', { class: 'row-buttons' }, ...(total > 0
      ? [h('button', { class: 'plate', onclick: () => settle(total) }, online ? 'Yes, refunded' : 'Yes, they fixed it'), h('button', { class: 'plate white', onclick: () => settle(0) }, 'Not this time')]
      : [h('button', { class: 'plate', onclick: () => settle(0) }, 'Split it')]), again));
}

function settle(saved) {
  const mine = job, { bill } = now;
  hush();
  saved = Math.round(saved * 100) / 100;
  const full = bill.total ?? now.itemsTotal, due = Math.round((full - saved) * 100) / 100;
  const open = now.flags.filter((f) => f.amount > 0 && !f.fine);
  const lines = corrected(bill, open, saved > 0);
  const party = now.party ||= { people: ['You'], byItem: false, eaters: bill.items.map(() => []), named: false };
  spike.put({ id: now.id, at: Date.now(), bill, sample: now.sample, changed: now.changed, saved });
  count();
  $('paper').querySelectorAll('.line').forEach((l) => l.classList.toggle('struck', saved > 0 && open.some((f) => f.ref === l.dataset.ref)));

  const canvas = h('canvas', { role: 'img' }), peopleBox = h('div', { class: 'people' }), modeBox = h('div'), sharesBox = h('div');
  const shares = () => split({ total: due, items: lines, eaters: party.byItem ? party.eaters : [], people: party.people.length });
  const blurb = () => {
    const n = party.people.length, each = shares(), even = !party.byItem;
    const foot = n > 1 ? (even ? `Split ${n} ways, ${money(each[0])} each` : `Split ${n} ways by what we had`) : 'Check yours before you pay';
    return saved > 0 ? { top: n > 1 ? 'We got back' : 'I got back', big: tidy(saved), foot } : { top: n > 1 ? 'Splitting' : 'Checked', big: tidy(due), foot };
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
      if (!v) return name.focus();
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
      i ? h('button', { class: 'plate small', 'aria-label': `Send ${p} their share`, onclick: () => share(`Hi ${p}, your share of ${bill.shop} is ${money(each[i])}.${saved > 0 ? ` That’s after getting ${money(saved)} back.` : ''}`) }, 'Send') : null))));
    paintCard();
  };

  const named = h('input', { type: 'checkbox' });
  named.checked = party.named;
  named.onchange = () => { party.named = named.checked; paintCard(); };
  const head = h('div', {}, saved > 0 ? h('div', { class: 'stamp' }, 'Refunded') : null, h('h2', {}, saved > 0 ? `You got ${money(saved)} back.` : `${money(due)} to pay`), saved > 0 ? verdict('refunded') : null);
  $('side').replaceChildren(h('section', { class: 'settle' }, head,
    h('div', { class: 'card-row' }, canvas, h('div', {},
      h('div', { class: 'row-buttons' }, h('button', { class: 'plate', onclick: send }, 'Send the card'), h('button', { class: 'plate white', onclick: save }, 'Save it')),
      h('label', { class: 'tick' }, named, bill.online ? 'Show the company’s name' : 'Show the shop’s name'))),
    h('h3', {}, 'Split it'), peopleBox, modeBox, sharesBox,
    h('div', { class: 'row-buttons' }, h('button', { class: 'plate', onclick: () => openSpike(now.id) }, 'Put it on my spike'), h('button', { class: 'quiet', onclick: () => { now.party = party; result(job); } }, 'Back to the bill'), h('button', { class: 'quiet', onclick: goHome }, 'Check another'))));
  paintSplit();
  $('side').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
  if (saved > 0) setTimeout(() => mine === job && confetti(head), 260);
}
const smallPrint = () => h('p', { class: 'fine' }, `${live ? '' : 'You’re in the demo, with prepared bills and your device’s own voice. '}${live ? 'Voices are AI-generated. ' : ''}Red Pen can misread a bill, so compare before you send anything. It isn’t legal advice.`);

const count = () => { const n = spike.all().length; $('spikeCount').textContent = n ? `(${n})` : ''; };

function openSpike(fresh) {
  const list = spike.all(), saved = spike.saved();
  $('spikeBody').replaceChildren(
    h('h2', {}, 'My spike'),
    h('p', { class: 'saved' }, saved.length ? `You got back ${new Intl.ListFormat('en').format(saved.map(([c, n]) => money(n, c)))}.` : list.length ? 'Nothing back yet. Refunds will add up here.' : 'No bills yet. Check one and it lands here.'),
    h('div', { class: 'stack' }, ...list.map((b, i) => h('div', { class: `slip${b.id === fresh ? ' new' : ''}`, style: `--r:${[-2, 1.4, -0.8, 2.1, -1.5][i % 5]}deg` },
      h('b', {}, b.bill.shop), h('span', {}, money(b.bill.total ?? 0, b.bill.currency)),
      h('div', {}, h('button', { 'aria-label': `Open ${b.bill.shop}`, onclick: () => { $('spike').close(); start({ ...b, bill: structuredClone(b.bill) }); } }, 'Open'),
        h('span', {}, b.saved > 0 ? `${money(b.saved, b.bill.currency)} back` : ''),
        h('button', { 'aria-label': `Remove ${b.bill.shop}`, onclick: () => { spike.pull(b.id); count(); openSpike(); } }, 'Remove'))))));
  if (!$('spike').open) $('spike').showModal();
}

// ---- Starting -------------------------------------------------------------------------------
async function start({ id, bill, sample = null, photo = null, changed = false }) {
  const mine = ++job;
  hush();
  stop();
  now = { id, bill, sample, photo, changed, words: {}, says: {}, flags: [], party: null };
  await ready;
  if (mine !== job) return;
  $('photoClip').hidden = !photo;
  $('window').parentElement.classList.toggle('has-photo', Boolean(photo));
  if (photo) document.querySelectorAll('#photoClip img,#photoView img').forEach((i) => { i.src = photo; });
  drawBill();
  $('window').classList.remove('done');
  $('paper').style.visibility = 'hidden';
  $('side').replaceChildren(h('p', { class: 'wait' }, 'Going through it line by line'));
  const wasHome = document.body.dataset.view === 'home';
  view('counter');
  await wait(wasHome ? 780 : 120);
  if (mine !== job) return;
  $('paper').style.visibility = '';
  await printBill(mine);
  if (mine === job) result(mine);
}

async function readBill(source) {
  if (!source) return;
  const file = source instanceof Blob ? source : null, isPdf = file?.type === 'application/pdf';
  if (file && !isPdf && !file.type.startsWith('image/')) return toast('Use a screenshot, photo or PDF. For anything else, paste the text.', true);
  await ready;
  if (!live) return toast('Checking your own bills needs the live app with a Sarvam key. Try one of the samples.');
  const mine = ++job;
  hush();
  let photo = null, words = file ? null : source;
  if (file) {
    try { photo = isPdf ? shrink(await (await import('./pdf.js')).pdfToCanvas(file), 2600) : shrink(await createImageBitmap(file, { imageOrientation: 'from-image' })); } catch { return toast('That file could not be opened. Try a screenshot instead.', true); }
  }
  if (mine !== job) return;
  stop();
  $('paper').replaceChildren();
  $('photoClip').hidden = !photo;
  if (photo) document.querySelectorAll('#photoClip img,#photoView img').forEach((i) => { i.src = photo; });
  $('window').classList.remove('done');
  $('printer').classList.remove('away');
  $('printer').classList.add('busy');
  $('editHint').hidden = true;
  $('side').replaceChildren(h('p', { class: 'wait' }, 'Reading your bill'), h('p', {}, 'Every line gets copied out first, then the sums get checked.'));
  view('counter');
  try {
    // PDFs go to Document AI for their text. If that fails, the picture of the page is read instead.
    if (isPdf && file.size < 3.9e6) words = await fetch(`api/pdf?language=${lang}`, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file }).then((r) => (r.ok ? r.json() : null)).then((d) => d?.text || null).catch(() => null);
    const { bill } = await api('read', words ? { text: words } : { image: photo });
    if (mine === job) start({ id: `b${Date.now()}`, bill, photo });
  } catch (err) {
    if (mine !== job) return;
    $('printer').classList.remove('busy');
    $('side').replaceChildren(h('div', { class: 'shake' }, h('h2', {}, 'That didn’t work'), h('p', { class: 'extra' }, err.message),
      h('div', { class: 'row-buttons' }, h('button', { class: 'plate', onclick: () => $('file').click() }, 'Try another file'), h('button', { class: 'plate white', onclick: () => openText() }, 'Paste the text'), h('button', { class: 'quiet', onclick: goHome }, 'Go back'))));
  }
}

function openText(text = '') {
  $('textForm').elements.text.value = text;
  $('textBox').returnValue = '';
  $('textBox').showModal();
}

function shrink(img, max = 1800) {
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = h('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.84);
}

// ---- Wiring ---------------------------------------------------------------------------------
terrazzo($('counter'));
$('home').onclick = goHome;
$('shoot').onclick = () => $('file').click();
$('file').onchange = (e) => { readBill(e.target.files[0]); e.target.value = ''; };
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
    stopNote = await record({ onLevel: (v) => $('sayBill').style.setProperty('box-shadow', `inset 0 0 0 2.5px var(--navy), 0 0 0 ${v * 14}px rgba(214,31,59,.3)`), onLimit: noteDone });
    $('sayBill').textContent = 'Stop, that’s all';
  } catch (err) { toast(micProblem(err), true); }
};
$('openSpike').onclick = () => openSpike();
$('photoClip').onclick = () => $('photoView').showModal();
document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', () => start({ id: `sample-${b.dataset.sample}`, sample: b.dataset.sample, bill: structuredClone(SAMPLES[b.dataset.sample].bill) })));
$('lang').onchange = (e) => {
  lang = e.target.value;
  store.set('redpen.lang', lang);
  hush();
  if (now?.ui && $('side').contains(now.ui.list)) { drawFlags(now.ui.list); fillSay(now.ui.say); }
};
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dropping'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('dropping'); readBill(e.dataTransfer.files[0]); });
addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])][0]; if (f) return readBill(f);
  const text = e.clipboardData?.getData('text/plain')?.trim();
  if (text?.length > 20 && document.body.dataset.view === 'home' && !e.target.closest?.('input,textarea')) openText(text.slice(0, 9000));
});
// Sample cards tip towards the cursor.
if (matchMedia('(hover: hover)').matches && !still.matches) document.querySelectorAll('.poster').forEach((p) => {
  p.addEventListener('pointermove', (e) => {
    p.style.setProperty('--ry', `${(e.offsetX / p.offsetWidth - 0.5) * 26}deg`);
    p.style.setProperty('--rx', `${(0.5 - e.offsetY / p.offsetHeight) * 22}deg`);
  });
  p.addEventListener('pointerleave', () => { p.style.removeProperty('--ry'); p.style.removeProperty('--rx'); });
});
// The 3D pen loads after everything else and is a bonus: without WebGL the page works the same.
Promise.all([import('./pen3d.js'), document.fonts.load('40px Shrikhand')]).then(([{ mountPen }]) => {
  pen3d = mountPen($('shutter'), $('pen3d'), $('inkLayer'));
  pen3d.awake(document.body.dataset.view === 'home');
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
