import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSubs, subTotals, perYear, perMonth, nextRenewal, daysUntil, readSubs } from '../public/js/subsmaths.js';

test('yearly and monthly cost, for every rhythm', () => {
  const s = (amount, every, currency = 'INR') => ({ amount, every, currency });
  assert.deepEqual([s(649, 'month'), s(1300, 'year'), s(99, 'week'), s(450, 'quarter')].map(perYear), [7788, 1300, 5148, 1800]);
  assert.equal(perMonth(s(1300, 'year')), 108.33);
  assert.equal(perMonth(s(1000, 'year', 'JPY')), 83); // no coins below one yen
});
test('what you keep and what you cut stay apart, per currency', () => {
  const t = subTotals([{ amount: 649, every: 'month', currency: 'INR' }, { amount: 399, every: 'month', currency: 'INR', cut: true }, { amount: 9.99, every: 'month', currency: 'USD' }]);
  assert.deepEqual([t.INR.year, t.INR.cutYear, t.INR.month, t.INR.cut, t.USD.year], [7788, 4788, 649, 1, 119.88]);
});
test('a renewal date in the past moves on, and month ends hold', () => {
  const now = Date.parse('2027-02-10T12:00:00Z');
  assert.equal(nextRenewal({ next: '2026-12-31', every: 'month' }, now), '2027-02-28');
  assert.equal(nextRenewal({ next: '2026-03-01', every: 'year' }, now), '2027-03-01');
  assert.equal(nextRenewal({ next: '2027-02-01', every: 'week' }, now), '2027-02-15');
  assert.equal(nextRenewal({ next: '2027-02-10', every: 'month' }, now), '2027-02-10');
  assert.equal(nextRenewal({ next: '', every: 'month' }, now), null);
  assert.equal(daysUntil('2027-02-12', now), 2);
});
test('a typed line is read without any help', () => {
  assert.deepEqual(readSubs('Music 119 a month, cloud storage ₹1,300 a year and gym 399').map((s) => [s.name, s.amount, s.currency, s.every]), [['Music', 119, 'INR', 'month'], ['Cloud storage', 1300, 'INR', 'year'], ['Gym', 399, 'INR', 'month']]);
  assert.deepEqual(readSubs('News $9.99 per month', 'EUR').map((s) => [s.name, s.amount, s.currency]), [['News', 9.99, 'USD']]);
  assert.deepEqual(readSubs('hello there'), []);
});
test('messy model output is cleaned', () => {
  assert.deepEqual(cleanSubs([{ name: ' Flix  tra ', amount: '649', currency: 'inr', every: 'monthly', next: 'soon' }, { name: '', amount: 5 }, { name: 'X', amount: -2 }, null], 'INR'), [{ name: 'Flix tra', amount: 649, currency: 'INR', every: 'month', next: '' }]);
});
test('the page fetches every script it needs up front', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8'), listed = new Set([...html.matchAll(/modulepreload" href="js\/([\w.]+)"/g)].map((m) => m[1])), seen = new Set();
  const walk = async (f) => {
    if (seen.has(f)) return;
    seen.add(f);
    const code = await readFile(new URL(`../public/js/${f}`, import.meta.url), 'utf8');
    for (const m of code.matchAll(/^(?:import|export)[^;]*?from '\.\/([\w.]+)';/gm)) await walk(m[1]);
  };
  await walk('app.js');
  assert.deepEqual([...seen].filter((f) => !listed.has(f)), []);
});
