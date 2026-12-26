import test from 'node:test';
import assert from 'node:assert/strict';
import { work, withTax, insideTax, offer, emi } from '../public/js/sums.js';

test('the calculator works things out in the right order', () => {
  assert.deepEqual(['2+3×4', '(2+3)×4', '10÷4', '0.1+0.2', '−5+8', '2×−3', '1,26,000÷3', '7−2−1', '.5×4'].map(work), [14, 20, 2.5, 0.3, 3, -6, 42000, 4, 2]);
});
test('percent means what a desk calculator means', () => {
  assert.deepEqual(['1000+18%', '24999−20%', '200×10%', '50%', '80÷50%', '100+10%+10%'].map(work), [1180, 19999.2, 20, 0.5, 160, 121]);
});
test('a sum that is not finished, or not a sum, gives nothing', () => {
  for (const line of ['', '5+', '(2+3', '2)', '5÷0', '1.2.3', 'alert(1)', '×4']) assert.equal(work(line), null, line);
});
test('tax, discount and EMI', () => {
  assert.deepEqual(withTax(10000, 18), { tax: 1800, total: 11800 });
  assert.deepEqual(insideTax(11800, 18), { before: 10000, tax: 1800 });
  assert.deepEqual(offer(1000, 20, 10), { pay: 720, saved: 280, real: 28 });
  assert.equal(Math.round(emi(80000, 15, 12).monthly * 100) / 100, 7220.66);
  assert.deepEqual(emi(12000, 0, 12), { monthly: 1000, total: 12000, interest: 0 });
});
