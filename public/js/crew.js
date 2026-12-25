// The work slip: who did what on this bill. Names and times come from the server's own notes, so it only lists work that happened.
import { h, env } from './kit.js';

const WHO = {
  m105b: 'Sarvam 105B', factory: 'Token Factory', prism: 'Sarvam Prism', docai: 'Document AI', dictate: 'Dictate', saaras: 'Saaras', translate: 'Sarvam Translate',
  bulbul: 'Bulbul', voice: 'Sarvam’s latest TTS model', studio: 'Content Studio', agents: 'Voice Agents',
};
const JOBS = {
  'read factory': 'Read the picture of your bill.', 'read m105b': 'Read the text of your bill.', 'read prism': 'Decided what each extra charge really is.',
  pdf: 'Read your PDF.', dictate: 'Wrote down the bill you said out loud.', words: 'Explained each problem in your language.', ui: 'Put this page in your language.',
  say: 'Wrote your message.', 'subs m105b': 'Read your list of subscriptions.', 'subs factory': 'Read your screenshot of subscriptions.', 'ask saaras': 'Heard your question.', 'ask m105b': 'Answered your question.', 'ask factory': 'Answered your question.', verdict: 'Gave the pen’s opinion.',
  speak: 'Spoke out loud.', hear: 'Heard you speak.', chat: 'Talked it over with you.', 'voicenote saaras': 'Checked you agreed to use your voice.', 'voicenote studio': 'Spoke your message in your own voice.',
  dub: 'Put their voice note in your language.', call: 'Took your practice call.',
};
const rows = new Map();
let foot = '';

const names = h('span', { class: 'crew-names', 'data-raw': true }), list = h('ul'), note = h('p');
export const crew = h('details', { class: 'crew' }, h('summary', {}, h('b', {}, 'Who checked this'), names), h('div', { class: 'crew-slip' }, list, note));

const row = (name, jobs, ms) => h('li', {}, h('b', { 'data-raw': true }, name), h('span', { class: 'crew-time', 'data-raw': true }, ms > 0 ? `${Math.max(0.1, ms / 1000).toFixed(1)} s` : ''), ...jobs.map((j) => h('small', {}, j)));
function paint(fresh) {
  names.textContent = ['Plain code', ...[...rows.keys()].map((k) => WHO[k])].join(', ');
  list.replaceChildren(row('Plain code', ['Did every sum, and matched the local rules. No AI touches the maths.']), ...[...rows].map(([k, r]) => {
    const li = row(WHO[k], [...r.jobs], r.ms);
    if (k === fresh) li.className = 'fresh';
    return li;
  }));
  note.textContent = foot;
}

/** A new bill gets a new slip. kind is own, sample, demo, device or again. */
export function newSlip(kind) {
  rows.clear();
  foot = {
    sample: 'Sample bills come already read. Add your own and Sarvam reads it.',
    demo: 'This is the demo, so Sarvam wasn’t used. With a key it reads photos and PDFs, writes and speaks.',
    device: 'This text was read on your device, without Sarvam.',
    again: 'You checked this bill before. This slip covers what happens from now on.',
  }[kind] || 'Listed only when it really happened. The times come from the server.';
  paint();
}

/** Adds what the server says was done for one request. */
env.work = (path, header) => {
  let last = '';
  for (const part of (header || '').split(',')) {
    const [who, ms] = part.trim().split(';');
    if (!Object.hasOwn(WHO, who)) continue;
    const r = rows.get(who) || { ms: 0, jobs: new Set() };
    r.ms += Number(ms) || 0;
    r.jobs.add(JOBS[`${path} ${who}`] || JOBS[path] || 'Helped out.');
    rows.set(last = who, r);
  }
  if (!last) return;
  paint(last);
  crew.classList.remove('new');
  void crew.offsetWidth;
  crew.classList.add('new');
};
