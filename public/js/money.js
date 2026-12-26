// Savings, charges that keep coming back, monthly limits and bank messages. All sums happen here, on your device.
import { guessType } from './check.js';
import { roundTo, amounts } from './currency.js';
const KEY = 'redpen.limits.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
// Bills are already in whole coins, so sums only need the noise taken off. Three places covers every currency.
const r2 = (n) => roundTo(n, 3);

export const limits = () => read();
export function setLimit(currency, amount) {
  const all = read();
  if (amount > 0) all[currency] = amount; else delete all[currency];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage is off */ }
}

const month = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}`; };
/** What was really paid this month in one currency: bills minus what came back. */
export const spent = (bills, currency, now = Date.now()) =>
  r2(bills.filter((b) => b.bill.currency === currency && month(b.at) === month(now)).reduce((a, b) => a + (b.bill.total || 0) - (b.saved || 0), 0));

/** Where a new amount would leave you: { share, left, level } with level ok, near (80%) or over. */
export function against(limit, already, extra = 0) {
  if (!(limit > 0)) return null;
  const sum = r2(already + extra), share = sum / limit;
  return { sum, share, left: r2(limit - sum), level: share > 1 ? 'over' : share >= 0.8 ? 'near' : 'ok' };
}

/** What was saved, per currency: back = refunds, kept = taken off before paying, better = the cheaper app won. */
export function savings(bills) {
  const out = {};
  for (const b of bills) {
    if (!(b.saved > 0 || b.better > 0)) continue;
    const s = (out[b.bill.currency] ||= { back: 0, kept: 0, better: 0, total: 0 });
    s[b.how === 'kept' ? 'kept' : 'back'] = r2(s[b.how === 'kept' ? 'kept' : 'back'] + (b.saved || 0));
    s.better = r2(s.better + (b.better || 0));
    s.total = r2(s.back + s.kept + s.better);
  }
  return out;
}

const DAY = 864e5;
const WAYS = {
  addon: 'Take it out at checkout, or cancel it in the app’s settings.',
  platform: 'Try the same order on another app, or with the shop directly.',
  delivery: 'Pick it up yourself, or put two orders into one.',
  packaging: 'Picking up or eating in can skip this.',
  service: 'This is already a tip, so you don’t need to add another.',
  cover: 'Say no before it reaches the table.',
  bag: 'Bring your own bag.',
};
/** Charges that eat into your money, biggest first. yearly needs a real pattern: two or more, spread over two weeks. */
export function leaks(bills) {
  const groups = new Map();
  for (const b of bills) {
    b.bill.charges.forEach((c, i) => {
      const type = c.type || guessType(c.name, b.bill.online);
      if (!(c.amount > 0) || !WAYS[type] || b.gone?.includes(`charge:${i}`)) return;
      const key = `${b.bill.currency} ${c.name.toLowerCase().trim()}`, g = groups.get(key) || { name: c.name, type, currency: b.bill.currency, sum: 0, times: 0, first: b.at, last: b.at };
      groups.set(key, Object.assign(g, { sum: r2(g.sum + c.amount), times: g.times + 1, first: Math.min(g.first, b.at), last: Math.max(g.last, b.at) }));
    });
  }
  return [...groups.values()].map(({ first, last, ...g }) => {
    const days = (last - first) / DAY, each = g.sum / g.times;
    return { ...g, tip: WAYS[g.type], yearly: g.times > 1 && days >= 14 ? Math.round(each * ((g.times - 1) / days) * 365) : null };
  }).sort((a, b) => b.sum - a.sum);
}

/** Two carts side by side. price is what you would really pay in each. */
export function compare(a, b) {
  const list = (x) => [...new Set(x.bill.items.map((i) => `${i.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} ${i.qty || 1}`))].sort().join('|'); // a line listed twice is one item
  const side = (x) => { const items = r2(x.bill.items.reduce((n, i) => n + i.amount, 0) - (x.fixed || 0)); return { shop: x.bill.shop, items, extras: r2(x.price - items), price: x.price }; };
  const diff = r2(a.price - b.price);
  return { a: side(a), b: side(b), diff: Math.abs(diff), cheaper: diff > 0 ? 'b' : diff < 0 ? 'a' : null, same: list(a) === list(b) };
}

const GOAL = 'redpen.goal.v1';
export const goal = () => { try { return JSON.parse(localStorage.getItem(GOAL)) || null; } catch { return null; } };
export function setGoal(g) { try { g ? localStorage.setItem(GOAL, JSON.stringify(g)) : localStorage.removeItem(GOAL); } catch { /* storage is off */ } }

/** Refunds that were promised or asked for and have not arrived. */
export const waiting = (bills, now = Date.now()) => bills.filter((b) => b.asked && !b.saved).map((b) => ({ ...b, late: now >= b.asked.due }));

/** A summary for the chatbot, so it never has to add anything up. */
export function summary(bills, now = Date.now()) {
  const out = {};
  for (const { bill, saved = 0, asked, at, how, better = 0, found = 0 } of bills) {
    const s = (out[bill.currency] ||= { bills: 0, paid_all_time: 0, paid_this_month: 0, worth_asking_about: 0, got_back: 0, kept_before_paying: 0, saved_by_switching_app: 0, waiting_for: 0, fees: {}, biggest: null });
    const paid = r2((bill.total || 0) - saved);
    s.bills++;
    s.paid_all_time = r2(s.paid_all_time + paid);
    if (month(at) === month(now)) s.paid_this_month = r2(s.paid_this_month + paid);
    if (how === 'kept') s.kept_before_paying = r2(s.kept_before_paying + saved); else s.got_back = r2(s.got_back + saved);
    if (found && !saved && !asked) s.worth_asking_about = r2(s.worth_asking_about + found);
    s.saved_by_switching_app = r2(s.saved_by_switching_app + better);
    if (asked && !saved) s.waiting_for = r2(s.waiting_for + asked.amount);
    for (const c of bill.charges) if (c.amount > 0 && !/\b(tax(es)?|vat|[csi]?gst|iva|tva)\b|round/i.test(c.name)) s.fees[c.name] = r2((s.fees[c.name] || 0) + c.amount);
    if (!s.biggest || bill.total > s.biggest.total) s.biggest = { shop: bill.shop, total: bill.total };
  }
  for (const s of Object.values(out)) s.saved_in_total = r2(s.got_back + s.kept_before_paying + s.saved_by_switching_app);
  for (const s of Object.values(out)) s.fees_total = r2(Object.values(s.fees).reduce((a, b) => a + b, 0));
  return out;
}

/** Reads the amount taken from a bank or UPI message, in any currency. Balances and limits are ignored. */
export function parseDebit(text, home = 'INR') {
  const found = [];
  for (const { amount, currency, at, end } of amounts(text, home)) {
    const before = text.slice(Math.max(0, at - 34), at).toLowerCase(), after = text.slice(at, end + 45).toLowerCase();
    if (/(bal(ance)?|avl|available|limit|outstanding|due)[^.]*$/.test(before)) continue;
    const taken = /debit|spent|paid|sent|charged|purchase|withdrawn|payment|deducted|abgebucht|cargo|compra|achat|débit/;
    found.push({ amount, currency, credit: /credit(ed)?|refund|received|reversed/.test(after) && !/debit/.test(before + after), score: (taken.test(before) ? 1 : 0) + (taken.test(after) ? 1 : 0) });
  }
  return found.sort((a, b) => b.score - a.score)[0] || null;
}

export const asCsv = (bills) => [['Date added', 'Seller', 'Bill date', 'Country', 'Currency', 'Total', 'Got back', 'Kept before paying', 'Saved by switching app', 'Waiting for'],
  ...bills.map((b) => [new Date(b.at).toISOString().slice(0, 10), b.bill.shop, b.bill.date, b.bill.country, b.bill.currency, b.bill.total ?? '', b.how === 'kept' ? 0 : b.saved || 0, b.how === 'kept' ? b.saved || 0 : 0, b.better || 0, b.asked && !b.saved ? b.asked.amount : 0])]
  .map((row) => row.map((v) => { const s = String(v ?? ''); const safe = /^[=+\-@\t]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; }).join(',')).join('\r\n');
