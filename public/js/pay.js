// Payment codes for an exact share. Red Pen never touches money: these open in the payer's own banking app.
export const METHODS = {
  upi: { name: 'UPI', currency: 'INR', label: 'Your UPI ID', hint: 'name@bank', ok: (v) => /^[\w.-]{2,64}@[a-z][a-z0-9.]{1,40}$/i.test(v) },
  sepa: { name: 'Bank transfer', currency: 'EUR', label: 'Your IBAN', hint: 'DE89 3704 0044 0532 0130 00', ok: ibanOk },
  paypal: { name: 'PayPal', currency: null, label: 'Your PayPal.me name', hint: 'yourname', ok: (v) => /^[a-z0-9]{1,20}$/i.test(v) },
};
import { digits } from './currency.js';
const PAYPAL = new Set('AUD BRL CAD CNY CZK DKK EUR HKD HUF ILS JPY MYR MXN TWD NZD NOK PHP PLN GBP SGD SEK CHF THB USD'.split(' '));
/** Null when no payment code covers the currency. */
export const methodFor = (currency) => (currency === 'INR' ? 'upi' : currency === 'EUR' ? 'sepa' : PAYPAL.has(currency) ? 'paypal' : null);

/** IBAN check digits: move the first four characters to the end, letters become numbers, remainder must be 1. */
export function ibanOk(value) {
  const v = value.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return false;
  let rest = 0;
  for (const c of v.slice(4) + v.slice(0, 4)) for (const d of /\d/.test(c) ? c : String(c.charCodeAt(0) - 55)) rest = (rest * 10 + Number(d)) % 97;
  return rest === 1;
}

const plain = (s, n) => s.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/[&=?#%\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** The text inside the QR code. */
export function payload(method, { to, name, amount, currency, note }) {
  const sum = amount.toFixed(method === 'paypal' && ['HUF', 'TWD'].includes(currency) ? 0 : digits(currency || 'EUR'));
  if (method === 'upi') return `upi://pay?${[['pa', to], ['pn', plain(name, 40) || 'Friend'], ['am', sum], ['cu', 'INR'], ['tn', plain(note, 40)]].map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`).join('&')}`;
  if (method === 'sepa') return ['BCD', '002', '1', 'SCT', '', name.trim().slice(0, 70), to.replace(/\s/g, '').toUpperCase(), `EUR${sum}`, '', '', plain(note, 100)].join('\n');
  return `https://paypal.me/${encodeURIComponent(to)}/${sum}${currency}`;
}
