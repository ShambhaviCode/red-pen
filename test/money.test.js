import test from 'node:test';
import assert from 'node:assert/strict';
import { spent, against, waiting, summary, parseDebit, asCsv, savings, leaks, compare } from '../public/js/money.js';
import { ibanOk, payload, methodFor, METHODS } from '../public/js/pay.js';
import { ALL_COUNTRIES, currencyOf, LANGUAGES, usualLanguage, ownName, countryName } from '../public/js/world.js';
import { SAMPLES } from '../public/js/samples.js';

const now = Date.UTC(2026, 11, 25, 12);
const bills = [
  { at: now, saved: 134.9, bill: SAMPLES.mumbai.bill },
  { at: now, saved: 0, asked: { amount: 7.89, due: now - 1 }, bill: SAMPLES.berlin.bill },
  { at: now - 40 * 864e5, saved: 0, bill: { ...SAMPLES.mumbai.bill, total: 500 } },
];
test('monthly spending counts what was really paid, per currency', () => {
  assert.equal(spent(bills, 'INR', now), 936.25);
  assert.equal(spent(bills, 'EUR', now), 81.18);
});
test('limits warn at 80% and when crossed', () => {
  assert.equal(against(1000, 500, 200).level, 'ok');
  assert.equal(against(1000, 500, 300).level, 'near');
  assert.deepEqual(against(1000, 900, 200), { sum: 1100, share: 1.1, left: -100, level: 'over' });
  assert.equal(against(0, 10), null);
});
test('late refunds are noticed', () => assert.deepEqual(waiting(bills, now).map((b) => [b.bill.shop, b.late]), [['Weltküche Express', true]]));
test('the chatbot gets finished sums, without tax counted as a fee', () => {
  const s = summary(bills, now);
  assert.equal(s.INR.got_back, 134.9);
  assert.equal(s.EUR.waiting_for, 7.89);
  assert.equal(s.EUR.fees_total, 6.38);
  assert.ok(!('GST' in s.INR.fees));
});
test('bank messages from several countries', () => {
  const amount = (t) => parseDebit(t)?.amount;
  assert.equal(amount('Rs.1,071.15 debited from A/c XX1234 on 24-12-26 to TIFFIN ROCKET UPI. Avl Bal Rs.45,210.00'), 1071.15);
  assert.equal(amount('Dear Customer, INR 2,368 spent on your card. Available limit INR 80,000'), 2368);
  assert.equal(amount('You paid £108.83 to Stagehand Tickets'), 108.83);
  assert.equal(amount('81,18 € abgebucht'), 81.18);
  assert.equal(parseDebit('Rs 134.90 refund credited to your account').credit, true);
  assert.equal(parseDebit('Your OTP is 445566'), null);
});
test('payment codes', () => {
  assert.equal(payload('upi', { to: 'asha@okbank', name: 'Asha & Co', amount: 312.08, currency: 'INR', note: 'Tiffin Rocket' }), 'upi://pay?pa=asha@okbank&pn=Asha%20Co&am=312.08&cu=INR&tn=Tiffin%20Rocket');
  assert.equal(payload('sepa', { to: 'DE89 3704 0044 0532 0130 00', name: 'Asha', amount: 27.1, note: 'Weltküche' }), 'BCD\n002\n1\nSCT\n\nAsha\nDE89370400440532013000\nEUR27.10\n\n\nWeltkuche');
  assert.equal(payload('paypal', { to: 'asha', amount: 5, currency: 'GBP' }), 'https://paypal.me/asha/5.00GBP');
  assert.ok(ibanOk('GB82 WEST 1234 5698 7654 32') && !ibanOk('DE89 3704 0044 0532 0130 01'));
  assert.ok(METHODS.upi.ok('asha.k@okhdfcbank') && !METHODS.upi.ok('asha@@x') && !METHODS.upi.ok('asha'));
  assert.deepEqual(['INR', 'EUR', 'JPY'].map(methodFor), ['upi', 'sepa', 'paypal']);
});
test('every country has a name, a real currency and a language', () => {
  assert.ok(ALL_COUNTRIES.length > 240);
  for (const c of ALL_COUNTRIES) {
    assert.notEqual(countryName(c), c);
    assert.doesNotThrow(() => new Intl.NumberFormat('en', { style: 'currency', currency: currencyOf(c) }).format(1));
    assert.ok(LANGUAGES.includes(usualLanguage(c)), c);
  }
  assert.deepEqual(['IN', 'JP', 'BR', 'TW', 'NO', 'EG'].map(usualLanguage), ['hi', 'ja', 'pt', 'zh-TW', 'no', 'ar']);
  assert.equal(new Set(LANGUAGES).size, LANGUAGES.length);
  assert.ok(LANGUAGES.every((l) => ownName(l).length > 1));
});
test('spreadsheet export is safe to open', () => assert.match(asCsv([{ at: now, saved: 0, bill: { ...SAMPLES.berlin.bill, shop: '=HYPERLINK("x")' } }]), /"'=HYPERLINK\(""x""\)"/));

const day = 864e5, tiffin = SAMPLES.mumbai.bill;
test('savings keep refunds, avoided charges and the cheaper app apart', () => {
  const all = [{ at: now, saved: 134.9, how: 'kept', bill: tiffin }, { at: now, saved: 20, bill: tiffin }, { at: now, saved: 0, better: 42, how: 'kept', bill: SAMPLES.mumbai2.bill }, { at: now, saved: 0, bill: tiffin }];
  assert.deepEqual(savings(all), { INR: { back: 20, kept: 134.9, better: 42, total: 196.9 } });
  assert.equal(summary(all, now).INR.saved_in_total, 196.9);
  assert.equal(summary(all, now).INR.got_back, 20);
});
test('repeat charges are added up, and a yearly figure needs a real pattern', () => {
  const once = leaks([{ at: now, bill: tiffin }]);
  assert.equal(once[0].name, 'Saver membership');
  assert.ok(once.every((l) => l.yearly === null && !/GST|Coupon/.test(l.name)));
  assert.equal(leaks([{ at: now, bill: tiffin }, { at: now - day, bill: tiffin }])[0].yearly, null);
  const fee = leaks([0, 10, 20].map((d) => ({ at: now - d * day, bill: tiffin }))).find((l) => l.name === 'Platform fee');
  assert.equal(fee.sum, 44.7);
  assert.equal(fee.yearly, 544); // 14.90 every ten days
});
test('a charge that was taken off or refunded is not a leak', () => {
  const at = tiffin.charges.findIndex((c) => c.name === 'Saver membership');
  assert.ok(!leaks([{ at: now, bill: tiffin, gone: [`charge:${at}`] }]).some((l) => l.name === 'Saver membership'));
});
test('two carts are compared on what you would really pay', () => {
  const c = compare({ bill: tiffin, price: 936.25 }, { bill: SAMPLES.mumbai2.bill, price: 894.25 });
  assert.equal(c.cheaper, 'b'); assert.equal(c.diff, 42); assert.equal(c.same, true);
  assert.equal(compare({ bill: tiffin, price: 10 }, { bill: SAMPLES.berlin.bill, price: 10 }).cheaper, null);
  assert.equal(compare({ bill: tiffin, price: 10 }, { bill: SAMPLES.berlin.bill, price: 10 }).same, false);
});

test('two carts are compared after the wrong items are fixed', () => {
  const item = (name, amount, qty = 1) => ({ name, qty, amount }), a = { bill: { shop: 'A', items: [item('Seats', 1800), item('Seats', 1800), item('Bag', 7500, 2)] }, price: 7500, fixed: 4300 }, b = { bill: { shop: 'B', items: [item('Bag', 5000, 2), item('Seats', 1800)] }, price: 7000 };
  const c = compare(a, b);
  assert.deepEqual([c.a.items, c.a.extras, c.b.extras, c.cheaper, c.diff, c.same], [6800, 700, 200, 'b', 500, true]);
});
