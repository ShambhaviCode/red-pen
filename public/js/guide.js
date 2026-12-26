// The pen talks you through the site: one short line at each moment, in a Sarvam voice, with the words on screen.
// It only speaks after a tap or a key press, and one button keeps it quiet for good.
import { $, h, env, api, store, BARS } from './kit.js';
import { VOICED } from './reader.js';
import { say, hush, unlock } from './voice.js';
import { parts } from './earmaths.js';
import { t } from './i18n.js';
import { isRtl } from './world.js';

const HORN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z" fill="currentColor"/>';
let on = store.get('redpen.voice') !== 'off', turn = 0, leaving = 0, waiting = null, touched = false;
export const voiceOn = () => on && env.live && VOICED.includes(env.lang);

const words = h('p', { 'data-raw': true }), hear = h('button', { class: 'plate small', type: 'button' }, 'Hear me');
const box = h('div', { class: 'caption', role: 'status', hidden: true }, h('span', { class: 'caption-bars', html: BARS, 'aria-hidden': 'true' }), words, hear,
  h('button', { class: 'caption-close', type: 'button', 'aria-label': 'Close', onclick: () => { quiet(); } }, '×'));

function leave(after) {
  const mine = turn;
  clearTimeout(leaving);
  leaving = setTimeout(() => { if (mine === turn) box.hidden = true; }, after);
}
function quiet() {
  turn++;
  waiting = null;
  if (box.classList.contains('talking')) hush();
  box.classList.remove('talking', 'loading');
  box.hidden = true;
}

function show(text, code, offer = false) {
  clearTimeout(leaving);
  words.textContent = text;
  words.lang = code;
  box.dir = isRtl(code) ? 'rtl' : 'ltr';
  hear.hidden = !offer;
  box.classList.remove('talking', 'loading');
  ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(box);
  box.hidden = false;
}

async function perform(text, code, mine, clip) {
  if (!env.live || !VOICED.includes(code)) return leave(7000);
  box.classList.add('loading');
  let mp3 = null;
  try { mp3 = await clip(); if (Array.isArray(mp3) && !(await mp3[0])) mp3 = null; } catch { mp3 = null; /* the words are on screen */ }
  if (mine !== turn || !on) return;
  box.classList.remove('loading');
  if (mp3) {
    box.classList.add('talking');
    await say(text, code, mp3);
  }
  if (mine !== turn) return;
  box.classList.remove('talking');
  leave(mp3 ? 2400 : 7000);
}

/** One line for this moment. Reading aloud or an open window keeps the floor, unless the line is about that window. */
export async function tell(line, about = null) {
  const busy = () => document.body.matches('.reading,.listening') || [...document.querySelectorAll('dialog[open]')].some((d) => d.id !== about);
  if (!on || busy()) return;
  const mine = ++turn, code = env.lang, text = await t(line);
  waiting = null;
  if (mine !== turn || !on || busy()) return;
  show(text, code);
  await perform(text, code, mine, async () => parts(text).map((part) => api('speak', { text: part, language: code, role: 'pen' }).then((d) => d.audio, () => null)));
}

const greetings = new Map();
function greeting(code) {
  if (!greetings.has(code)) greetings.set(code, fetch(`api/hello?lang=${code}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error('No greeting')))).catch((err) => { greetings.delete(code); throw err; }));
  return greetings.get(code);
}
/** Browsers stay silent until the first tap, so the greeting waits on screen with a button. */
async function greet(aloud) {
  if (!on || !env.live) return;
  const mine = ++turn, code = env.lang;
  let hi;
  try { hi = await greeting(code); } catch { return; }
  if (mine !== turn || !on || document.body.dataset.view !== 'home' || $('talk').open) return;
  const go = () => { waiting = null; show(hi.text, code); return perform(hi.text, code, mine, async () => hi.audio); };
  if (aloud || touched) return go();
  show(hi.text, code, Boolean(hi.audio));
  waiting = hi.audio ? go : null;
  leave(9000);
}

function paint() {
  const b = $('voice');
  b.innerHTML = `${HORN}${on ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="M17 9.5l5 5M22 9.5l-5 5"/>'}</svg><span>${on ? 'Voice: on' : 'Voice: off'}</span>`;
  b.setAttribute('aria-pressed', String(on));
}

export function setupGuide() {
  document.body.append(box);
  paint();
  $('voice').onclick = () => {
    on = !on;
    store.set('redpen.voice', on ? 'on' : 'off');
    paint();
    if (on) greet(true); else { quiet(); hush(); }
  };
  hear.onclick = () => waiting?.();
  document.addEventListener('redpen:listen', quiet);
  // The line steps aside as soon as you scroll or press something else, so it never sits on top of a price.
  const aside = (e) => { if (!box.hidden && !box.matches('.talking,.loading') && !e.target.closest?.('.caption')) quiet(); };
  addEventListener('scroll', aside, { capture: true, passive: true });
  addEventListener('click', (e) => { if (e.target.closest?.('button,a,input,select,textarea')) aside(e); }, true);
  // The first tap on an empty part of the page is enough. A tap on a button does what the button says.
  const first = (e) => {
    unlock();
    touched = true;
    removeEventListener('pointerdown', first, true);
    removeEventListener('keydown', first, true);
    if (e.type === 'pointerdown' && !e.target.closest?.('button,a,input,select,textarea,dialog,.caption')) waiting?.();
  };
  addEventListener('pointerdown', first, true);
  addEventListener('keydown', first, true);
  setTimeout(() => { if (!touched) greet(false); }, 1400);
}
export const greetAgain = () => { if (document.body.dataset.view === 'home') greet(touched); };
