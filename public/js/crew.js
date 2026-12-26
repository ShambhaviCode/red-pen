// The work slip: who did what on this bill. Names and times come from the server's own notes, so it only lists work that happened.
import { h, env } from './kit.js';

const WHO = {
  m105b: 'Sarvam 105B', factory: 'Token Factory', prism: 'Sarvam Prism', docai: 'Document AI', dictate: 'Dictate', saaras: 'Saaras', translate: 'Sarvam Translate',
  bulbul: 'Bulbul', voice: 'Sarvam’s latest TTS model', studio: 'Content Studio', agents: 'Voice Agents', managed: 'Managed Agents',
};
// Whole sentences with a subject, so no language can mistake them for orders.
const JOBS = {
  'read factory': 'It read the picture of your bill.', 'read m105b': 'It read the text of your bill.', 'read prism': 'It decided what each extra charge really is.',
  pdf: 'It read your PDF.', dictate: 'It wrote down what you said.', words: 'It explained each problem in your language.', ui: 'It translated this page.',
  say: 'It wrote your message.', 'subs m105b': 'It read your list of subscriptions.', 'subs factory': 'It read your screenshot of subscriptions.', 'ask saaras': 'It heard your question.', 'ask m105b': 'It answered your question.', 'ask factory': 'It answered your question.', verdict: 'It gave the pen’s opinion.',
  speak: 'It spoke the words out loud.', hear: 'It heard you speak.', chat: 'It talked with you.', 'voicenote saaras': 'It checked that you agreed to use your voice.', 'voicenote studio': 'It spoke your message in your own voice.',
  dub: 'It translated their voice note.', call: 'It took your practice call.', plan: 'It planned your next month.',
};
const rows = new Map();
let foot = '';

const names = h('span', { class: 'crew-names', 'data-raw': true }), list = h('ul'), note = h('p');
export const crew = h('details', { class: 'crew' }, h('summary', {}, h('b', {}, 'Who checked this'), names), h('div', { class: 'crew-slip' }, list, note));

const row = (name, jobs, ms) => h('li', {}, h('b', { 'data-raw': true }, name), h('span', { class: 'crew-time', 'data-raw': true }, ms > 0 ? `${Math.max(0.1, ms / 1000).toFixed(1)} s` : ''), ...jobs.map((j) => h('small', {}, j)));
function paint(fresh) {
  names.textContent = ['Plain code', ...[...rows.keys()].map((k) => WHO[k])].join(', ');
  list.replaceChildren(row('Plain code', ['It did every sum and matched the local rules. No AI touches the maths.']), ...[...rows].map(([k, r]) => {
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
