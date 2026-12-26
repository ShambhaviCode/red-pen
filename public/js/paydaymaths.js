// The sums behind the payday plan. Plain code, shared by the page, the server and the tests.
import { roundTo, digits } from './currency.js';

/** From this yearly rate up, a debt goes before savings. Below it, the loan keeps its normal payments. */
export const STEEP = 12;
const LIMITS = { income: 1e10, must: 1e10, share: 100, saved: 1e11, owed: 1e11, rate: 200, day: 31 };

/** Numbers from a form or a model, down to ones that make sense. Anything else becomes 0. */
export function cleanPay(raw) {
  const out = {};
  for (const [k, max] of Object.entries(LIMITS)) { const n = Number(raw?.[k]); out[k] = Number.isFinite(n) && n > 0 && n <= max ? n : 0; }
  out.day = Math.round(out.day);
  return out;
}

/** Months until a debt is gone when the same amount goes to it every month, and the interest on the way. null when it never ends. */
export function clearDebt(owed, yearly, monthly) {
  if (!(owed > 0)) return { months: 0, interest: 0, spare: 0 };
  const r = yearly / 1200;
  if (!(monthly > owed * r)) return null;
  let left = owed, interest = 0, months = 0;
  while (left > 1e-9 && months < 1200) { const i = left * r; interest += i; left += i - monthly; months++; }
  return left > 1e-9 ? null : { months, interest, spare: -left };
}

/** What goes first on payday, what is left to spend, and when the debt is gone and the buffer is full. */
export function payPlan(given, currency = 'INR', extra = 0) {
  const p = cleanPay(given), r = (n) => roundTo(n, digits(currency)), free = r(p.income - p.must);
  if (!p.income) return null;
  if (free <= 0) return { short: r(-free) };
  const want = (p.income * p.share) / 100, move = Math.floor(Math.min(want, free)), monthly = move + extra, spend = r(free - move);
  const steep = p.owed > 0 && p.rate >= STEEP, debt = steep && move > 0 ? clearDebt(p.owed, p.rate, monthly) : null, stuck = steep && !debt;
  const full = (months) => {
    const target = r(p.must * months), need = Math.max(0, target - p.saved - (debt?.spare || 0));
    return { target, months: p.saved >= target ? 0 : stuck || !monthly ? null : (debt?.months || 0) + Math.ceil(need / monthly) };
  };
  return { move, spend, perDay: r(Math.floor(spend / 30)), capped: want > free, steep, stuck, firstInterest: r((p.owed * p.rate) / 1200), debt: debt && { months: debt.months, interest: r(debt.interest) }, three: full(3), six: full(6) };
}

const iso = (y, m, d) => new Date(Date.UTC(y, m, Math.min(d, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))).toISOString().slice(0, 10);
/** The next payday, today included. Day 31 is the last day of a short month. n skips that many paydays. */
export function nextPayday(day, n = 0, now = Date.now()) {
  const [y, m, d] = new Date(now).toLocaleDateString('en-CA').split('-').map(Number), here = iso(y, m - 1, day);
  return iso(y, m - 1 + n + (Number(here.slice(8)) < d ? 1 : 0), day);
}

// ---- A day to think -------------------------------------------------------------------------
export const DAY = 864e5;
/** What was not bought, per currency, and what is still waiting. */
export function waitTotals(items) {
  const out = {};
  for (const i of items) if (i.done === 'skipped') { const t = (out[i.currency] ||= { kept: 0, count: 0 }); t.kept = roundTo(t.kept + i.amount, digits(i.currency)); t.count++; }
  return out;
}
