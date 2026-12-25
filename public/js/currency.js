// Every currency in circulation: how many decimals it has, how its numbers are written, and its name.
import { ALL_COUNTRIES, currencyOf } from './world.js';

const WHOLE = new Set('BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX VND VUV XAF XOF XPF'.split(' '));
const MILS = new Set('BHD IQD JOD KWD LYD OMR TND'.split(' '));
/** Decimals a currency really has: none for yen, three for a Kuwaiti dinar, two for most. */
export const digits = (c) => (WHOLE.has(c) ? 0 : MILS.has(c) ? 3 : 2);
export const roundTo = (n, d = 2) => { const k = 10 ** d; return Math.round((n + Number.EPSILON) * k) / k; };

// Local money without an official code. Each of these trades one for one with the currency beside it, where there is one.
const LOCAL = {
  ABK: ['Abkhazian apsar'], CKD: ['Cook Islands dollar', 'NZD'], EHP: ['Sahrawi peseta'], FOK: ['Faroese króna', 'DKK'], GGP: ['Guernsey pound', 'GBP'], IMP: ['Manx pound', 'GBP'], JEP: ['Jersey pound', 'GBP'],
  KID: ['Kiribati dollar', 'AUD'], NUD: ['Niue dollar', 'NZD'], PND: ['Pitcairn Islands dollar', 'NZD'], PRB: ['Transnistrian ruble'], SLS: ['Somaliland shilling'], TVD: ['Tuvaluan dollar', 'AUD'],
};
export const peg = (c) => LOCAL[c]?.[1] || c;
export const CURRENCIES = [...new Set([...ALL_COUNTRIES.map(currencyOf), 'ZWG', 'SVC', ...Object.keys(LOCAL)])].sort();
const names = new Intl.DisplayNames('en', { type: 'currency' });
export const currencyName = (c) => LOCAL[c]?.[0] || ({ ZWG: 'Zimbabwe Gold', XCG: 'Caribbean guilder', SLE: 'Sierra Leonean leone' })[c] || names.of(c);

// Prices in these are normally shown without decimals, but a bill may still print them.
const bare = (c) => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: c }).resolvedOptions().maximumFractionDigits === 0; } catch { return false; } };
// Many currencies share $, £, ¥, kr or Rs. Only the best known one goes by the bare sign.
const style = new Map();
function signFor(cur) {
  if (!style.has(cur)) {
    let narrow = '';
    try { narrow = new Intl.NumberFormat('en', { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency').value; } catch { /* the code is used instead */ }
    style.set(cur, ['$', '£', '¥', 'kr', 'Rs'].includes(narrow) && !['USD', 'GBP', 'JPY'].includes(cur) ? 'symbol' : 'narrowSymbol');
  }
  return style.get(cur);
}
export function money(n, cur) {
  const d = digits(cur), least = Number.isInteger(n) && bare(cur) ? 0 : d;
  try { return new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en', { style: 'currency', currency: cur, currencyDisplay: signFor(cur), minimumFractionDigits: least, maximumFractionDigits: d }).format(n); } catch { return `${cur} ${n.toFixed(d)}`; }
}
/** How far off a total can be before it matters. Shops round to the nearest coin they have. */
export const slackFor = (cur, big) => (bare(cur) ? Math.max(1, big * 0.0005) : digits(cur) === 3 ? 0.05 : big > 200 ? 1 : 0.05);

const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1c50, 0xabf0];
/** Reads 1,234.50 and 1.234,50 and 1 234,50 and १,२३४.५० as the same number. Null when there is none. */
export function readNumber(raw, d = 2) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  let s = String(raw ?? '').replace(/\p{Nd}/gu, (c) => { const p = c.codePointAt(0), z = ZEROS.find((x) => p >= x && p < x + 10); return z ? p - z : c; }).replace(/٫/g, '.').replace(/[٬'’\s]/g, '').replace(/[−–]/g, '-').replace(/[^\d.,-]/g, '');
  const minus = s.startsWith('-') || s.endsWith('-');
  s = s.replace(/-/g, '').replace(/^[.,]+(?=\d{1,3}[.,])|[.,]+$/g, '');
  if (!/\d/.test(s)) return null;
  const dot = s.lastIndexOf('.'), comma = s.lastIndexOf(','), last = Math.max(dot, comma);
  if (last >= 0) {
    const mark = s[last], after = s.length - last - 1, many = s.split(mark).length > 2, both = dot >= 0 && comma >= 0;
    const thousands = !both && (many || (after === 3 && !/^0[.,]/.test(s) && (d !== 3 || mark === ',')));
    s = thousands ? s.replace(/[.,]/g, '') : `${s.slice(0, last).replace(/[.,]/g, '')}.${s.slice(last + 1)}`;
  }
  const n = Number(s);
  return Number.isFinite(n) ? (minus ? -n : n) : null;
}

const SIGNS = { '₹': 'INR', '£': 'GBP', '€': 'EUR', '¥': 'JPY', '₩': 'KRW', '₫': 'VND', '₦': 'NGN', '₱': 'PHP', '฿': 'THB', '₪': 'ILS', '₺': 'TRY', '₽': 'RUB', '₴': 'UAH', '₸': 'KZT', '₡': 'CRC', '₲': 'PYG', '₵': 'GHS', '₭': 'LAK', '₮': 'MNT', '৳': 'BDT', '៛': 'KHR', '₾': 'GEL', '₼': 'AZN', '֏': 'AMD', R$: 'BRL', RM: 'MYR', 'zł': 'PLN', 'Kč': 'CZK' };
const DOLLARS = new Set('USD CAD AUD NZD SGD HKD MXN ARS CLP COP TWD BBD BMD BND BSD BZD DOP FJD GYD JMD KYD LRD NAD SBD SRD TTD UYU XCD'.split(' ')), RUPEES = new Set(['INR', 'PKR', 'LKR', 'NPR', 'MUR', 'SCR']), CROWNS = new Set(['SEK', 'NOK', 'DKK', 'ISK', 'CZK', 'FOK']);
const MONEY = new RegExp(`(?:\\b(${CURRENCIES.join('|')})|(R\\$|RM|[₹£€¥₩₫₦₱฿₪₺₽₴₸₡₲₵₭₮৳៛₾₼֏]|(?:US|CA|A|NZ|S|HK)?\\$|\\brs\\.?|\\bkr\\.?))\\s*([\\d][\\d.,'’]*)|([\\d][\\d.,'’]*)\\s*(?:(${CURRENCIES.join('|')})\\b|(€|kr\\b|zł|Kč|₫|₽|₴|₸|₺|£|\\$))`, 'giu');
/** Every amount in a text with its currency. A bare $, Rs or kr is taken as home when that fits. */
export function amounts(text, home = 'USD') {
  return [...text.matchAll(MONEY)].map((m) => {
    const code = (m[1] || m[5])?.toUpperCase(), sign = m[2] || m[6] || '', low = sign.toLowerCase().replace('.', '');
    const currency = code || (low === 'rs' ? (RUPEES.has(home) ? home : 'INR') : low === 'kr' ? (CROWNS.has(home) ? home : 'SEK') : sign === '$' ? (DOLLARS.has(home) ? home : 'USD')
      : sign.endsWith('$') && sign !== 'R$' ? { US: 'USD', CA: 'CAD', A: 'AUD', NZ: 'NZD', S: 'SGD', HK: 'HKD' }[sign.slice(0, -1).toUpperCase()] : SIGNS[sign] || SIGNS[sign.toUpperCase()] || home);
    return { currency, amount: readNumber(m[3] || m[4], digits(currency)), at: m.index, end: m.index + m[0].length };
  }).filter((x) => x.amount > 0);
}
