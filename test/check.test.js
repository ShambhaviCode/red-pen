import test from 'node:test';
import assert from 'node:assert/strict';
import { check, toAsk, taxOnTop, guessType } from '../public/js/check.js';
import { SAMPLES } from '../public/js/samples.js';
import { PAPER } from './fixtures.js';
import { cleanBill, parseJson } from '../lib/parse.js';

const kinds = (b) => check(b).flags.map((f) => `${f.ref} ${f.kind} ${f.amount}`);

test('Mumbai: wrong sum, repeat line, service charge', () => {
  assert.deepEqual(kinds(PAPER.mumbai.bill), ['item:3 maths 20', 'item:6 twice 70', 'charge:0 service 205']);
  assert.equal(toAsk(check(PAPER.mumbai.bill).flags), 295);
});
test('London: optional service and a total that is too high', () => {
  assert.deepEqual(kinds(PAPER.london.bill), ['charge:0 service 7.13', 'total maths 2']);
});
test('New York: wrong sum, and a tip that is a heads-up only', () => {
  assert.deepEqual(kinds(PAPER.newyork.bill), ['item:3 maths 4', 'charge:1 tip 0']);
});
test('a correct bill raises nothing, with tax on top or already inside', () => {
  const items = [{ name: 'Soup', qty: 2, rate: 5, amount: 10 }];
  assert.deepEqual(kinds({ items, charges: [{ name: 'VAT', percent: 20, amount: 2 }], subtotal: 10, total: 12 }), []);
  assert.deepEqual(kinds({ items, charges: [{ name: 'VAT', percent: 20, amount: 1.67 }], subtotal: null, total: 10 }), []);
  assert.deepEqual(kinds({ items, charges: [{ name: 'Discount', percent: 10, amount: -1 }], subtotal: 10, total: 9 }), []);
});
test('price above MRP, wrong tax percentage, unknown fee', () => {
  assert.deepEqual(kinds({ items: [{ name: 'Water', qty: 2, rate: 30, mrp: 20, amount: 60 }], charges: [], subtotal: 60, total: 60 }), ['item:0 mrp 20']);
  assert.deepEqual(kinds({ items: [{ name: 'Tea', qty: 1, rate: 100, amount: 100 }], charges: [{ name: 'GST', percent: 5, amount: 18 }], subtotal: 100, total: 118 }), ['charge:0 maths 13']);
  assert.deepEqual(kinds({ items: [{ name: 'Tea', qty: 1, rate: 100, amount: 100 }], charges: [{ name: 'Ambience fee', percent: null, amount: 40 }], subtotal: 100, total: 140 }), ['charge:0 other 40']);
});
test('charge names in several languages', () => {
  assert.deepEqual(['Propina', 'Taxa de serviço', 'Coperto', 'IVA 16%', 'CGST', 'S.C.', 'Carry bag'].map(guessType), ['service', 'service', 'cover', 'tax', 'tax', 'service', 'bag']);
  assert.deepEqual(['Service fee', 'Delivery partner tip', 'Donation', 'Travel insurance', 'Convenience fee'].map((n) => guessType(n, true)), ['platform', 'service', 'addon', 'addon', 'platform']);
});
test('messy model output is cleaned', () => {
  const b = cleanBill(parseJson('```json\n{"shop":" A  B ","currency":"INR","items":[{"name":"Tea","amount":"1,250.50"},{"name":"","amount":3},{"name":"X"}],"total":"₹ 1,250.50"}\n```'));
  assert.equal(b.shop, 'A B');
  assert.deepEqual(b.items, [{ name: 'Tea', qty: null, rate: null, mrp: null, amount: 1250.5 }]);
  assert.equal(b.total, 1250.5);
  assert.equal(parseJson('sorry'), null);
});
test('online: slipped-in extras and checkout fees, by country', async () => {
  assert.deepEqual(kinds(SAMPLES.mumbai.bill), ['item:2 maths 20', 'charge:2 platform 14.9', 'charge:3 addon 99']);
  assert.deepEqual(kinds(SAMPLES.berlin.bill), ['item:5 twice 5.9', 'charge:1 fee 0', 'charge:2 addon 1.99']);
  assert.match(check(SAMPLES.berlin.bill).flags[2].url, /europa\.eu/);
  assert.deepEqual(kinds(SAMPLES.london.bill), ['charge:0 platform 9.9', 'charge:1 platform 2.95', 'charge:2 addon 7.98', 'total maths 3']);
  assert.deepEqual(kinds(SAMPLES.newyork.bill), ['item:1 maths 18', 'charge:0 platform 105']);
  assert.equal(taxOnTop(check(SAMPLES.mumbai.bill).flags), 1);       // GST was on the food only
  assert.equal(taxOnTop(check(SAMPLES.newyork.bill).flags), 18.14);  // tax was on the fee too
  assert.deepEqual(kinds({ ...SAMPLES.newyork.bill, kind: 'shopping' }), ['item:1 maths 18', 'charge:0 fee 0']); // the US rule covers tickets and stays only
  assert.deepEqual(check({ ...SAMPLES.london.bill, country: 'DE' }).flags.map((f) => [f.kind, Boolean(f.url)]), [['fee', false], ['fee', false], ['addon', true], ['maths', false]]);
});
test('anything marked fine drops out of the total', () => {
  const { flags } = check(PAPER.mumbai.bill);
  flags[1].fine = true;
  assert.equal(toAsk(flags), 225);
});

test('everyday bills: cab, hospital, phone, dinner, supermarket', () => {
  assert.deepEqual(kinds(SAMPLES.cab.bill), ['charge:1 platform 20', 'charge:2 ridetip 50']); // the toll is fine
  assert.deepEqual(kinds(SAMPLES.hospital.bill), ['item:3 twice 450', 'item:4 mrp 55', 'charge:0 misc 950']);
  assert.deepEqual(kinds(SAMPLES.phone.bill), ['item:1 maths 19', 'charge:0 vas 49']);
  assert.deepEqual(kinds(SAMPLES.dinner.bill), ['charge:0 service 133']);
  assert.deepEqual(kinds(SAMPLES.shop.bill), ['item:1 mrp 50', 'charge:0 bag 15']);
  assert.equal(taxOnTop(check(SAMPLES.phone.bill).flags), 12.24);
  for (const id of ['cab', 'hospital', 'phone']) assert.ok(check(SAMPLES[id].bill).flags.some((f) => /\.gov\.in/.test(f.url || '')), id);
});
test('those rules stay in India, and elsewhere the usual ones apply', () => {
  assert.deepEqual(kinds({ ...SAMPLES.cab.bill, country: 'US' }), ['charge:1 fee 0', 'charge:2 tip 0']);
  assert.deepEqual(kinds({ ...SAMPLES.phone.bill, country: 'US' }), ['item:1 maths 19', 'charge:0 addon 49']);
});

test('an extra printed among the items is still questioned', () => {
  const phone = cleanBill({ shop: 'Koel', country: 'IN', currency: 'INR', kind: 'subscription', items: [{ name: 'Monthly plan', qty: 1, rate: 499, amount: 499 }, { name: 'Extra data', qty: 2, rate: 19, amount: 57 }, { name: 'Caller tune', amount: 49 }], charges: [{ name: 'GST', percent: 18, amount: 108.9 }], subtotal: 605, total: 713.9 });
  assert.deepEqual(kinds(phone), ['item:1 maths 19', 'charge:0 vas 49']);
  assert.equal(phone.subtotal, 556);
  assert.equal(taxOnTop(check(phone).flags), 12.24);
  // What you really bought stays where it is.
  for (const [kind, name] of [['subscription', 'Gym membership'], ['other', 'Car insurance'], ['shopping', 'Screen protector']]) assert.equal(cleanBill({ currency: 'INR', kind, items: [{ name, amount: 900 }, { name: 'Towel', amount: 50 }], charges: [], total: 950 }).items.length, 2, name);
});

test('the family trip on the front page adds up', () => {
  const { bill } = SAMPLES.flight, { flags } = check(bill);
  assert.deepEqual(flags.map((f) => f.amount), [2500, 1800, 1400, 1196]);
  assert.equal(Math.round((bill.total - toAsk(flags) - taxOnTop(flags)) * 100) / 100, 37590);
});
