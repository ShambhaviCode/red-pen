// A working calculator with a paper tape, and the four sums people reach for most: tax, a discount, two packs side by side and an EMI.
import { $, h, env, toast, money } from './kit.js';
import { work, withTax, insideTax, offer, emi, packs } from './sums.js';
import { currencyOf } from './world.js';
import { digits, readNumber, roundTo } from './currency.js';
import { setLimit } from './money.js';

const KEYS = ['C', '( )', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '⌫', '0', '.', '='];
const NAMES = { C: 'Clear', '( )': 'Brackets', '%': 'Percent', '÷': 'Divide', '×': 'Multiply', '−': 'Minus', '+': 'Plus', '⌫': 'Delete the last one', '.': 'Decimal point', '=': 'Equals' };
const cur = () => currencyOf(env.country), cash = (n) => money(roundTo(n, digits(cur())), cur());
const plain = (n) => new Intl.NumberFormat(cur() === 'INR' ? 'en-IN' : 'en', { maximumFractionDigits: 6 }).format(n);
const pretty = (s) => s.replace(/\d+(\.\d*)?/g, (x) => { const [a, b] = x.split('.'); return plain(Number(a)) + (b === undefined ? '' : `.${b}`); }).replace(/([+−×÷])/g, ' $1 ');

let line = '', done = false, tape = [], tab = 'keys';
const answer = () => work(line) ?? work(line.replace(/[+−×÷(.]+$/, ''));

function press(k) {
  const op = /[+−×÷]/.test(k);
  if (k === 'C') { line = ''; done = false; } else if (k === '⌫') { line = done ? '' : line.slice(0, -1); done = false; } else if (k === '=') {
    const n = work(line);
    if (n === null) { if (line) toast('That sum isn’t finished yet.'); return paint(); }
    if (/[+−×÷%]/.test(line.replace(/^−/, ''))) tape = [...tape, { line, n }].slice(-20);
    line = String(n).replace('-', '−'); done = true;
  } else {
    if (done && !op && k !== '%') line = '';
    done = false;
    if (k === '( )') { const open = (line.match(/\(/g) || []).length > (line.match(/\)/g) || []).length; k = open && /[\d)%]$/.test(line) ? ')' : /[\d)%]$/.test(line) ? '×(' : '('; }
    if (op && !line && k !== '−') return;
    if (op && /[+−×÷]$/.test(line)) line = line.slice(0, -1);
    if (k === '.' && /\.\d*$/.test(line)) return;
    if (k === '%' && !/[\d)]$/.test(line)) return;
    if (line.length < 60) line += k;
  }
  paint();
}

function paint() {
  const n = answer(), now = $('calcNow');
  if (!now) return;
  $('calcTape').replaceChildren(...tape.map((t) => h('li', {}, h('button', { type: 'button', 'aria-label': `Use ${plain(t.n)} again`, onclick: () => { line = done || !/[+−×÷(]$/.test(line) ? String(t.n).replace('-', '−') : line + String(t.n); done = false; paint(); } }, h('span', {}, pretty(t.line)), h('b', {}, plain(t.n))))));
  $('calcTape').scrollTop = 1e6;
  now.textContent = line ? pretty(line) : '0';
  now.scrollLeft = 1e6;
  $('calcSum').textContent = !done && n !== null && /[+−×÷%]/.test(line.replace(/^−/, '')) ? `= ${plain(n)}` : '';
  $('calcUse').hidden = !(n > 0);
}

const value = () => roundTo(answer() ?? 0, digits(cur()));
const keysTab = () => [
  h('div', { class: 'calc-paper', 'data-raw': true }, h('ol', { id: 'calcTape', 'aria-label': 'Earlier sums' }), h('div', { id: 'calcNow', 'aria-live': 'polite' }), h('div', { id: 'calcSum' })),
  h('div', { class: 'calc-keys', 'data-raw': true }, ...KEYS.map((k) => h('button', { type: 'button', class: /^\d|\.$/.test(k) ? 'n' : k === '=' ? 'eq' : 'op', 'aria-label': NAMES[k] || k, onclick: () => press(k) }, k))),
  h('div', { class: 'row-buttons calc-use', id: 'calcUse', hidden: true },
    h('button', { class: 'plate small', type: 'button', onclick: () => navigator.clipboard.writeText(String(value())).then(() => toast('Copied.'), () => toast('Your browser didn’t allow copying.', true)) }, 'Copy'),
    h('button', { class: 'plate small', type: 'button', onclick: () => { setLimit(cur(), value()); toast(`Your monthly limit is now ${cash(value())}.`); } }, 'Make it my monthly limit')),
];

/** A small form whose answer changes while you type. */
function form(fields, sum) {
  const out = h('dl', { class: 'calc-out', 'aria-live': 'polite' }), inputs = fields.map(([label, start, chips]) => {
    const input = h('input', { inputmode: 'decimal', value: start, oninput: () => run() });
    return { input, el: h('label', {}, label, input, chips ? h('span', { class: 'calc-chips', 'data-raw': true }, ...chips.map((c) => h('button', { type: 'button', onclick: () => { input.value = c; run(); } }, `${c}%`))) : null) };
  });
  const run = () => {
    const n = inputs.map((f) => readNumber(f.input.value || '0', 2) ?? 0);
    out.replaceChildren(...(n[0] > 0 ? sum(...n) : []).map(([label, v, big]) => h('div', { class: big ? 'due' : '' }, h('dt', {}, label), h('dd', { 'data-raw': true }, v))));
  };
  run();
  return [h('div', { class: 'calc-form' }, ...inputs.map((f) => f.el)), out];
}
const TABS = {
  keys: ['Sums', keysTab],
  tax: ['Tax', () => form([['Amount', '10,000'], ['Tax rate, %', '18', cur() === 'INR' ? [5, 18, 40] : [5, 10, 20]]], (a, r) => { const on = withTax(a, r), inside = insideTax(a, r); return [['Tax to add', cash(on.tax)], ['With tax', cash(on.total), true], ['If tax is already inside, the tax is', cash(inside.tax)], ['And the price before tax', cash(inside.before)]]; })],
  off: ['Discount', () => form([['Price', '24,999'], ['Discount, %', '20', [10, 20, 50]], ['Extra offer, %', '10']], (p, o, x) => { const r = offer(p, Math.min(o, 100), Math.min(x, 100)); return [['You pay', cash(r.pay), true], ['You save', cash(r.saved)], ['Real discount', `${plain(roundTo(r.real, 1))}%`]]; })],
  packs: ['Packs', () => form([['Pack A, price', '285'], ['Pack A, size in g, ml or pieces', '500'], ['Pack B, price', '499'], ['Pack B, size', '1,000']], (p, s, q, t) => { if (!(s > 0 && q > 0 && t > 0)) return []; const r = packs(p, s, q, t); return [['100 of pack A', cash(r.a)], ['100 of pack B', cash(r.b)], ['Cheaper', r.cheaper ? `Pack ${r.cheaper}, ${plain(roundTo(r.less, 1))}% less` : 'Both cost the same', true]]; })],
  emi: ['EMI', () => form([['Loan or price', '80,000'], ['Interest a year, %', '15'], ['Months', '12']], (p, r, m) => { if (!(m >= 1)) return []; const e = emi(p, r, Math.round(m)); return [['Every month', cash(e.monthly), true], ['Total you pay', cash(e.total)], ['Interest, the extra cost', cash(e.interest)]]; })],
};

function show(box) {
  const pick = (id) => { tab = id; show(box); };
  box.replaceChildren(
    h('div', { class: 'calc-tabs', role: 'group', 'aria-label': 'Kind of sum' }, ...Object.entries(TABS).map(([id, [name]]) => h('button', { type: 'button', 'aria-pressed': String(id === tab), onclick: () => pick(id) }, name))),
    ...TABS[tab][1]());
  if (tab === 'keys') paint();
}

let sheet = null;
export function openCalc() {
  if (!sheet) {
    const box = h('div', { class: 'calc-box', tabindex: '-1' });
    sheet = h('dialog', { class: 'sheet calc', id: 'calc', 'aria-label': 'Calculator' }, h('form', { method: 'dialog' }, h('button', { class: 'plate small' }, 'Close')), h('h2', {}, 'Calculator'), box);
    sheet.addEventListener('keydown', (e) => {
      if (tab !== 'keys' || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = { '*': '×', x: '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', Delete: 'C', c: 'C', ',': '.', ')': '( )', '(': '( )' }[e.key] || e.key;
      if (!KEYS.includes(k) || (e.key === 'Enter' && e.target.closest('form,.calc-tabs,.calc-use'))) return;
      e.preventDefault();
      press(k);
      const b = [...sheet.querySelectorAll('.calc-keys button')].find((x) => x.textContent === k);
      b?.classList.add('down');
      setTimeout(() => b?.classList.remove('down'), 110);
    });
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
    sheet.render = () => show(box);
    document.body.append(sheet);
  }
  sheet.render();
  sheet.showModal();
  sheet.querySelector('.calc-box').focus(); // so Enter means equals, not Close
}
