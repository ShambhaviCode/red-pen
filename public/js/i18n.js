// Switches every label on the page. It watches the page for English text and swaps it, so no screen can be forgotten.
import { api, env, store, toast } from './kit.js';
import { isRtl } from './world.js';

// Never touched: bills, names, amounts, and anything already written in the person's language.
const SKIP = '[data-raw],.paper,.flags b,.flags p:not(.step),.flags a,.flags .src,blockquote,q,select,option,script,style,textarea,.logo,.person,.shares b,.who span,.who button,.num,.sum,.amt,.no,.chat-log,.slip b,svg';
const AMOUNT = /(?:\b[A-Z]{1,3}[$¥]\s?|[₹$£€¥₩]\s?|\b[A-Z]{3}\s)?-?\d[\d.,]*%?/g;
const original = new WeakMap(), nodes = new Set();
let words = {}, timer = 0, lang = 'en';

const split = (text) => { const parts = []; return { key: text.trim().replace(AMOUNT, (m) => { const tail = m.match(/[.,]$/)?.[0] || ''; parts.push(tail ? m.slice(0, -1) : m); return `{${parts.length - 1}}${tail}`; }), parts }; };
const fill = (line, parts) => line.replace(/\{(\d)\}/g, (_, i) => parts[i] ?? '');
const useful = (text) => /\p{L}{2}/u.test(text);

function put(node) {
  const text = original.get(node);
  if (text === undefined) return;
  const { key, parts } = split(text);
  const line = lang === 'en' ? null : words[key];
  const next = line ? text.match(/^\s*/)[0] + fill(line, parts) + text.match(/\s*$/)[0] : text;
  if (node.nodeType === 3) { if (node.data !== next) node.data = next; } else if (node.placeholder !== next) node.placeholder = next;
}

function collect(root) {
  const seen = (n) => {
    const text = n.nodeType === 3 ? n.data : n.placeholder;
    if (!useful(text)) return;
    const was = original.get(n);
    if (was === undefined || (text !== was && text !== show(was))) original.set(n, text);
    nodes.add(n);
  };
  if (root.nodeType === 3) return void (root.parentElement && !root.parentElement.closest(SKIP) && seen(root));
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (n) => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
  for (let n = walk.currentNode; n; n = walk.nextNode()) if (n.nodeType === 3 || (n.placeholder && n.tagName === 'INPUT')) seen(n);
}
const show = (text) => { const { key, parts } = split(text), line = lang === 'en' ? null : words[key]; return line ? text.match(/^\s*/)[0] + fill(line, parts) + text.match(/\s*$/)[0] : text; };

async function refresh() {
  for (const n of nodes) if (!n.isConnected) nodes.delete(n);
  nodes.forEach(put);
  if (lang === 'en' || !env.live) return;
  const mine = lang, missing = [...new Set([...nodes].map((n) => split(original.get(n)).key))].filter((k) => !(k in words));
  if (!missing.length) return;
  try {
    for (let i = 0; i < missing.length; i += 100) {
      const part = missing.slice(i, i + 100), { lines } = await api('ui', { language: mine, lines: part });
      if (mine !== lang) return;
      part.forEach((k, j) => { words[k] = lines[j]; });
      nodes.forEach(put);
    }
    store.set(`redpen.ui2.${mine}`, JSON.stringify(Object.fromEntries(Object.entries(words).filter(([, line]) => line)))); // a missing line is asked for again next time
  } catch (err) { if (mine === lang) { missing.forEach((k) => { words[k] ??= null; }); toast(err.message, true); } }
}

/** Translates one line for places the watcher leaves alone, such as the chat. Lines asked for together travel together. */
let queue = new Map(), sending = null;
function ask(key) {
  if (!sending) sending = new Promise((done) => setTimeout(done, 40)).then(async () => {
    const mine = lang, keys = [...queue.keys()];
    queue = new Map(); sending = null;
    const { lines } = await api('ui', { language: mine, lines: keys });
    if (mine === lang) keys.forEach((k, i) => { words[k] = lines[i]; });
  });
  queue.set(key, true);
  return sending;
}
export async function t(text) {
  if (lang === 'en' || !env.live) return text;
  const { key, parts } = split(text), mine = lang;
  if (!words[key]) try { await ask(key); } catch { return text; }
  return mine === lang && words[key] ? fill(words[key], parts) : text;
}

export function setLanguage(next) {
  lang = next;
  words = {};
  if (next !== 'en') {
    try { words = JSON.parse(store.get(`redpen.ui2.${next}`)) || {}; } catch { /* start again */ }
  }
  document.documentElement.lang = next;
  document.body.classList.toggle('rtl', isRtl(next));
  refresh();
  headline();
}

/** The headline moves as one sentence, because word order differs. The brackets mark the word to circle. */
const HEADLINE = {
  hi: 'पैसे उसी के, जो [चुना]।', bn: 'দাম শুধু তার, যা [বেছেছেন]।', ta: 'பணம் [கேட்டதற்கு] மட்டும்.', te: 'డబ్బు [ఎంచుకున్న] వాటికే.', mr: 'पैसे त्याचेच, जे [निवडलं].', gu: 'પૈસા એના જ, જે [પસંદ કર્યું].', kn: 'ಹಣ [ಕೇಳಿದ್ದಕ್ಕೆ] ಮಾತ್ರ.', ml: 'പണം [ചോദിച്ചതിന്] മാത്രം.', pa: 'ਪੈਸੇ ਉਸੇ ਦੇ, ਜੋ [ਚੁਣਿਆ]।', od: 'ଦାମ କେବଳ ତାହାର, ଯାହା [ବାଛିଛନ୍ତି]।', ur: 'پیسے اسی کے، جو [چنا]۔',
  es: 'Paga solo lo que [elegiste].', fr: 'Paie ce que tu as [choisi].', pt: 'Pague só o que [escolheu].', de: 'Zahl nur, was du [gewählt] hast.', it: 'Paga solo ciò che hai [scelto].', id: 'Bayar yang kamu [pilih] saja.', ja: '[選んだもの]だけ払おう。', ar: 'ادفع فقط مقابل ما [اخترته].',
};
const h1 = document.querySelector('h1'), inEnglish = h1.innerHTML;
async function headline() {
  const mine = lang, line = HEADLINE[lang] || await t('Pay for what you [chose].');
  if (mine !== lang) return;
  const [, before, word, after] = line.match(/^(.*)\[(.+)\](.*)$/) || [];
  h1.innerHTML = inEnglish;
  h1.className = h1.style = h1.dir = '';
  if (lang === 'en' || !word || line === 'Pay for what you [chose].') return;
  const ring = h1.querySelector('.ring'), svg = ring.querySelector('svg');
  const end = /^\p{P}+$/u.test(after) ? after : ''; // a full stop stays beside its word
  ring.replaceChildren(word + end, svg);
  h1.replaceChildren(before, ring, end ? '' : after);
  h1.dir = isRtl(lang) ? 'rtl' : 'ltr';
  h1.classList.toggle('script', /[^\u0000-\u024f\u2000-\u206f]/.test(line)); // the sign lettering only covers Latin
  // Long words shrink until the longest one fits beside the pen, or on the phone.
  await document.fonts.load('60px Anek').catch(() => {});
  if (mine !== lang) return;
  h1.style.width = 'min-content';
  const room = Math.min(780, innerWidth > 900 ? innerWidth * 0.64 : innerWidth - 60);
  h1.style.setProperty('--fit', Math.min(1, room / h1.offsetWidth).toFixed(3));
  h1.style.width = '';
}

new MutationObserver((list) => {
  let fresh = false;
  for (const m of list) {
    if (m.type === 'characterData') { const n = m.target; if (n.parentElement?.closest(SKIP) || n.data === show(original.get(n) ?? '\0')) continue; collect(n); fresh = true; }
    for (const n of m.addedNodes) { collect(n); fresh = true; }
  }
  if (!fresh) return;
  nodes.forEach(put);
  clearTimeout(timer);
  timer = setTimeout(refresh, 160);
}).observe(document.body, { childList: true, subtree: true, characterData: true });
collect(document.body);
