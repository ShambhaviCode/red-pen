/** Reads the first JSON value in a model reply, with or without a code fence. */
export function parseJson(reply, open = '{', close = '}') {
  const start = reply.indexOf(open), end = reply.lastIndexOf(close);
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(reply.slice(start, end + 1)); } catch { return null; }
}

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) && Math.abs(n) < 1e10 ? n : null;
};
const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Turns whatever the model read into a bill with known fields and types. */
export function cleanBill(raw) {
  const items = (Array.isArray(raw?.items) ? raw.items : []).slice(0, 60)
    .map((i) => ({ name: str(i?.name, 80), qty: num(i?.qty), rate: num(i?.rate), mrp: num(i?.mrp), amount: num(i?.amount) }))
    .filter((i) => i.name && i.amount !== null);
  const charges = (Array.isArray(raw?.charges) ? raw.charges : []).slice(0, 12)
    .map((c) => ({ name: str(c?.name, 60), percent: num(c?.percent), amount: num(c?.amount) }))
    .filter((c) => c.name && c.amount !== null);
  return {
    shop: str(raw?.shop, 60) || 'Your bill',
    date: str(raw?.date, 30),
    country: /^[A-Z]{2}$/.test(raw?.country) ? raw.country : '',
    currency: /^[A-Z]{3}$/.test(raw?.currency) ? raw.currency : 'USD',
    online: raw?.online === true,
    kind: ['food', 'tickets', 'lodging', 'travel', 'shopping', 'subscription', 'restaurant', 'medical'].includes(raw?.kind) ? raw.kind : 'other',
    items, charges, subtotal: num(raw?.subtotal), total: num(raw?.total),
  };
}
