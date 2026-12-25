import test from 'node:test';
import assert from 'node:assert/strict';
import { scan } from '../public/js/scan.js';
import { check } from '../public/js/check.js';

const flags = (bill) => check(bill).flags.map((f) => [f.ref, f.kind, f.amount]);

test('a pasted food order is read and checked in plain code', () => {
  const bill = scan('Order from Tiffin Rocket\n24 Dec 2026, 8:15 pm\nOrder ID 88120093\nVegetable biryani 2 x ₹289.00 ₹578.00\nMango sorbet 2 x ₹79.00 ₹178.00\nSubtotal ₹756.00\nDelivery ₹35.00\nPlatform fee ₹14.90\nSaver membership ₹99.00\nGST 5% ₹37.80\nCoupon FEAST -₹100.00\nTotal ₹842.70', 'IN');
  assert.equal(bill.shop, 'Tiffin Rocket');
  assert.equal(bill.date, '24 Dec 2026');
  assert.deepEqual([bill.currency, bill.country, bill.online], ['INR', 'IN', true]);
  assert.deepEqual(bill.items.map((i) => [i.name, i.qty, i.rate, i.amount]), [['Vegetable biryani', 2, 289, 578], ['Mango sorbet', 2, 79, 178]]);
  assert.deepEqual(bill.charges.map((c) => [c.name, c.percent, c.amount]), [['Delivery', null, 35], ['Platform fee', null, 14.9], ['Saver membership', null, 99], ['GST', 5, 37.8], ['Coupon FEAST', null, -100]]);
  assert.deepEqual([bill.subtotal, bill.total], [756, 842.7]);
  assert.deepEqual(flags(bill), [['item:1', 'maths', 20], ['charge:1', 'platform', 14.9], ['charge:2', 'addon', 99]]);
});

test('other currencies and ways of writing prices', () => {
  const euro = scan('Café Grün\nLinsensuppe 1 x 8,90 € 8,90 €\nHafermilch Latte 4,20 €\nTotal 13,10 €', 'DE');
  assert.deepEqual([euro.currency, euro.country, euro.total], ['EUR', 'DE', 13.1]);
  assert.deepEqual(euro.items.map((i) => i.amount), [8.9, 4.2]);
  const till = scan('Tea 1 x 20 = 30', 'IN');
  assert.deepEqual([till.items[0].name, till.items[0].qty, till.items[0].rate, till.items[0].amount, till.currency], ['Tea', 1, 20, 30, 'INR']);
  const dollars = scan('HOTEL ALDER\n2 nights room $400.00\nResort fee $45.00\nAmount due: $445.00', 'IN');
  assert.deepEqual([dollars.currency, dollars.country, dollars.kind, dollars.total], ['USD', 'US', 'lodging', 445]);
  assert.equal(scan('Falafel wrap ×2 ₹240\n3 Masala dosa ₹270/-\nTotal: Rs. 510', 'IN').items.map((i) => `${i.name} ${i.qty} ${i.amount}`).join(), 'Falafel wrap 2 240,Masala dosa 3 270');
});

test('a confirmation email, a ticket and a till slip in French', () => {
  const mail = scan('Hi, your order from Green Bowl is confirmed!\n2 x Lime soda ₹120\nItem total ₹120.00\nDelivery partner fee ₹32.00\nTo Pay ₹152.00\nPaid via UPI', 'IN');
  assert.deepEqual([mail.shop, mail.subtotal, mail.total, mail.charges[0].name], ['Green Bowl', 120, 152, 'Delivery partner fee']);
  const gig = scan('Ticket price £45.00 x 2  £90.00\nBooking fee £9.00\nOrder total £99.00', 'IN');
  assert.deepEqual([gig.items[0].name, gig.items[0].qty, gig.items[0].rate, gig.kind, gig.country], ['Ticket price', 2, 45, 'tickets', 'GB']);
  const slip = scan('Pain complet 1,80\nTVA 5,5% 0,10\nTOTAL TTC EUR 1,90', 'FR');
  assert.deepEqual([slip.items.length, slip.charges[0].percent, slip.total], [1, 5.5, 1.9]);
});

test('names that end in a word like a currency code keep it', () => {
  const bill = scan('Green Kitchen\nIced tea 60\nTofu pan 140\nExtra jam, 2 pcs 30\nTotal INR 230', 'IN');
  assert.deepEqual(bill.items.map((i) => i.name), ['Iced tea', 'Tofu pan', 'Extra jam, 2 pcs']);
  assert.deepEqual([bill.shop, bill.total, bill.currency], ['Green Kitchen', 230, 'INR']);
  assert.deepEqual(flags(bill), []);
});

test('text without prices is not a bill', () => {
  assert.equal(scan('Hello, are you coming to dinner at 8:30?', 'IN'), null);
  assert.equal(scan('Call 9876543210', 'IN'), null);
  assert.equal(scan('Your OTP is 445566. Table 4', 'IN'), null);
});
test('the shop is found on the same line as the date', () => {
  const shop = (first) => scan(`${first}\nVeg thali 180\nTotal 180`, 'IN').shop;
  assert.equal(shop('Tiffin Rocket, order 24 Dec 2026, Mumbai'), 'Tiffin Rocket');
  assert.equal(shop('Order date: 24 Dec 2026'), 'Your bill');
});
