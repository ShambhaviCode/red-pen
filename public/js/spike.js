// Checked bills, kept in this browser only.
const KEY = 'redpen.spike.v1';
let bills = [];
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (Array.isArray(saved)) bills = saved.filter((b) => b?.id && Array.isArray(b.bill?.items) && Array.isArray(b.bill?.charges));
} catch { /* private mode or damaged data: start empty */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bills)); } catch { /* storage is off or full */ } };

export const all = () => bills;
export function put(entry) { const old = bills.find((b) => b.id === entry.id); if (old) entry = { ...entry, at: old.at }; bills = [entry, ...bills.filter((b) => b.id !== entry.id)].slice(0, 60); save(); }
export function pull(id) { bills = bills.filter((b) => b.id !== id); save(); }
/** Totals per currency, since a rupee and a pound can't be added. */
export function saved() {
  const out = {};
  for (const b of bills) if (b.saved > 0) out[b.bill.currency] = (out[b.bill.currency] || 0) + b.saved;
  return Object.entries(out);
}
