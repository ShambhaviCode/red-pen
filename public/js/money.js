// Monthly limits, refunds on the way, and matching a bank message. All sums happen here, on your device.
const KEY = 'redpen.limits.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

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

/** Refunds that were promised or asked for and have not arrived. */
export const waiting = (bills, now = Date.now()) => bills.filter((b) => b.asked && !b.saved).map((b) => ({ ...b, late: now >= b.asked.due }));

/** A summary for the chatbot, so it never has to add anything up. */
export function summary(bills, now = Date.now()) {
  const out = {};
  for (const { bill, saved = 0, asked, at } of bills) {
    const s = (out[bill.currency] ||= { bills: 0, paid_all_time: 0, paid_this_month: 0, got_back: 0, waiting_for: 0, fees: {}, biggest: null });
    const paid = r2((bill.total || 0) - saved);
    s.bills++;
    s.paid_all_time = r2(s.paid_all_time + paid);
    if (month(at) === month(now)) s.paid_this_month = r2(s.paid_this_month + paid);
    s.got_back = r2(s.got_back + saved);
    if (asked && !saved) s.waiting_for = r2(s.waiting_for + asked.amount);
    for (const c of bill.charges) if (c.amount > 0 && !/\b(tax(es)?|vat|[csi]?gst|iva|tva)\b|round/i.test(c.name)) s.fees[c.name] = r2((s.fees[c.name] || 0) + c.amount);
    if (!s.biggest || bill.total > s.biggest.total) s.biggest = { shop: bill.shop, total: bill.total };
  }
  for (const s of Object.values(out)) s.fees_total = r2(Object.values(s.fees).reduce((a, b) => a + b, 0));
  return out;
}

/** Reads the amount taken from a bank or UPI message. Balances and limits are ignored. */
export function parseDebit(text) {
  const found = [];
  const re = /(?:(rs\.?|inr|usd|eur|gbp|₹|\$|£|€)\s*)([\d.,]*\d)|([\d.,]*\d)\s*(inr|usd|eur|gbp|€|kr|zł)/gi;
  for (const m of text.matchAll(re)) {
    let raw = m[2] || m[3];
    if (/,\d{2}$/.test(raw) && !/\.\d/.test(raw.slice(raw.lastIndexOf(',')))) raw = raw.replace(/\./g, '').replace(/,(\d{2})$/, '.$1');
    const amount = Number(raw.replace(/,/g, ''));
    if (!(amount > 0)) continue;
    const before = text.slice(Math.max(0, m.index - 34), m.index).toLowerCase(), after = text.slice(m.index, m.index + 60).toLowerCase();
    if (/(bal(ance)?|avl|available|limit|outstanding|due)[^.]*$/.test(before)) continue;
    const taken = /debit|spent|paid|sent|charged|purchase|withdrawn|payment|deducted|abgebucht|cargo|compra/;
    found.push({ amount, credit: /credit(ed)?|refund|received|reversed/.test(after) && !/debit/.test(before + after), score: (taken.test(before) ? 1 : 0) + (taken.test(after) ? 1 : 0) });
  }
  if (!found.length) return null;
  return found.sort((a, b) => b.score - a.score)[0];
}

export const asCsv = (bills) => [['Date added', 'Seller', 'Bill date', 'Country', 'Currency', 'Total', 'Got back', 'Waiting for'],
  ...bills.map((b) => [new Date(b.at).toISOString().slice(0, 10), b.bill.shop, b.bill.date, b.bill.country, b.bill.currency, b.bill.total ?? '', b.saved || 0, b.asked && !b.saved ? b.asked.amount : 0])]
  .map((row) => row.map((v) => { const s = String(v ?? ''); const safe = /^[=+\-@\t]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; }).join(',')).join('\r\n');
