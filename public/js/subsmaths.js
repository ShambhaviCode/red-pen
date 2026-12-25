// The sums behind subscriptions. Plain code, shared by the page, the server and the tests.
import { roundTo, digits, readNumber } from './currency.js';

const A_YEAR = { week: 52, month: 12, quarter: 4, year: 1 };
export const EVERY = Object.keys(A_YEAR);
const DAY = 864e5;
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s));

/** What came back from a model or a form, down to fields the page knows. */
export function cleanSubs(raw, home = 'INR') {
  return (Array.isArray(raw) ? raw : []).slice(0, 30).map((s) => ({
    name: String(s?.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), amount: Number(s?.amount),
    currency: /^[A-Z]{3}$/.test(s?.currency) ? s.currency : home, every: EVERY.includes(s?.every) ? s.every : 'month', next: isDay(s?.next) ? s.next : '',
  })).filter((s) => s.name && s.amount > 0 && s.amount < 1e9);
}

export const perYear = (s) => roundTo(s.amount * A_YEAR[s.every], digits(s.currency));
export const perMonth = (s) => roundTo((s.amount * A_YEAR[s.every]) / 12, digits(s.currency));

/** Per currency: what you keep paying and what you would stop paying, by the month and by the year. */
export function subTotals(subs) {
  const out = {};
  for (const s of subs) {
    const t = (out[s.currency] ||= { month: 0, year: 0, cutMonth: 0, cutYear: 0, count: 0, cut: 0 }), d = digits(s.currency);
    if (s.cut) { t.cutYear = roundTo(t.cutYear + perYear(s), d); t.cut++; } else { t.year = roundTo(t.year + perYear(s), d); t.count++; }
    t.month = roundTo(t.year / 12, d);
    t.cutMonth = roundTo(t.cutYear / 12, d);
  }
  return out;
}

/** The next time it renews. A date that has passed moves on by its own rhythm. */
export function nextRenewal(s, now = Date.now()) {
  if (!isDay(s.next)) return null;
  const [y, m, d] = s.next.split('-').map(Number), today = new Date(new Date(now).toLocaleDateString('en-CA') + 'T00:00:00Z').getTime();
  if (s.every === 'week') { let t = Date.UTC(y, m - 1, d); if (t < today) t += Math.ceil((today - t) / (7 * DAY)) * 7 * DAY; return new Date(t).toISOString().slice(0, 10); }
  const jump = { month: 1, quarter: 3, year: 12 }[s.every];
  for (let i = 0; i < 1200; i++) {
    const first = Date.UTC(y, m - 1 + i * jump, 1), at = new Date(first), last = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 0)).getUTCDate();
    const t = first + (Math.min(d, last) - 1) * DAY;
    if (t >= today) return new Date(t).toISOString().slice(0, 10);
  }
  return null;
}
export const daysUntil = (day, now = Date.now()) => Math.round((Date.parse(day) - Date.parse(new Date(now).toLocaleDateString('en-CA'))) / DAY);

/** Reads "music 119 a month, cloud storage 1,300 a year" without any help, for the demo and for when there's no connection. */
export function readSubs(text, home = 'INR') {
  const signs = { '₹': 'INR', $: 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY' };
  return cleanSubs(text.split(/[\n;]|,(?!\d{2,3}(?:\D|$))|\band\b/i).map((part) => {
    const n = part.match(/([₹$€£¥]|rs\.?|inr|usd|eur|gbp)?\s*(\d[\d.,]*)/i);
    if (!n) return null;
    const code = n[1] ? signs[n[1]] || (/^rs/i.test(n[1]) ? 'INR' : n[1].toUpperCase()) : home;
    const every = /week/i.test(part) ? 'week' : /quarter|3 months|three months/i.test(part) ? 'quarter' : /year|annual|yearly/i.test(part) ? 'year' : 'month';
    const name = part.replace(n[0], ' ').replace(/\b(?:a|per|every|each|for|is|costs?|at)\b|\b(?:week|month|quarter|year|annual)(?:ly)?\b|\/|\bmo\b|\byr\b/gi, ' ').replace(/\s+/g, ' ').trim();
    return { name: name && name[0].toUpperCase() + name.slice(1), amount: readNumber(n[2].replace(/[.,]$/, ''), digits(code)), currency: code, every };
  }).filter(Boolean), home);
}
