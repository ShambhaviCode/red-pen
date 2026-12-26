import test from 'node:test';
import assert from 'node:assert/strict';
import { payPlan, clearDebt, cleanPay, nextPayday, waitTotals } from '../public/js/paydaymaths.js';
import { calendarText, monthly } from '../public/js/ics.js';

const ME = { income: 85000, must: 42000, share: 20, saved: 30000, owed: 40000, rate: 42, day: 1 };

test('savings go first, and the rest is split over the month', () => {
  const p = payPlan(ME);
  assert.deepEqual([p.move, p.spend, p.perDay, p.capped, p.firstInterest], [17000, 26000, 866, false, 1400]);
});
test('a costly debt goes before the buffer, and its last month spills over', () => {
  // 40,000 + 1,400 − 17,000 = 24,400. + 854 − 17,000 = 8,254. + 288.89 − 17,000 leaves 8,457.11 spare.
  const d = clearDebt(40000, 42, 17000);
  assert.deepEqual([d.months, Math.round(d.interest * 100) / 100, Math.round(d.spare * 100) / 100], [3, 2542.89, 8457.11]);
  const p = payPlan(ME); // 1,26,000 − 30,000 − 8,457.11 is 6 more paydays
  assert.deepEqual([p.three.target, p.three.months, p.six.months], [126000, 9, 16]);
  assert.equal(payPlan({ ...ME, owed: 0 }).three.months, 6);
});
test('interest that is never covered, a cheap loan, and must-pays above income', () => {
  assert.equal(clearDebt(500000, 42, 17000), null);
  assert.equal(payPlan({ ...ME, owed: 500000 }).stuck, true);
  assert.equal(payPlan({ ...ME, owed: 500000 }).three.months, null);
  const cheap = payPlan({ ...ME, rate: 9 });
  assert.deepEqual([cheap.steep, cheap.debt, cheap.three.months], [false, null, 6]);
  assert.equal(payPlan({ ...ME, must: 90000 }).short, 5000);
  assert.equal(payPlan({ ...ME, must: 80000 }).move, 5000);
  assert.equal(payPlan({}), null);
});
test('what you stop paying for makes the buffer come sooner', () => assert.ok(payPlan(ME, 'INR', 4198).three.months < payPlan(ME).three.months));
test('numbers that make no sense are dropped', () => assert.deepEqual(cleanPay({ income: '85000', must: -4, share: 900, rate: 'x', day: 40 }), { income: 85000, must: 0, share: 0, saved: 0, owed: 0, rate: 0, day: 0 }));
test('paydays on the 31st land on the last day of a short month', () => {
  const now = Date.parse('2026-12-26T12:00:00Z');
  assert.deepEqual([nextPayday(1, 0, now), nextPayday(31, 0, now), nextPayday(31, 2, now), nextPayday(26, 0, now), nextPayday(25, 1, now)], ['2027-01-01', '2026-12-31', '2027-02-28', '2026-12-26', '2027-02-25']);
  assert.equal(monthly(5), 'FREQ=MONTHLY;BYMONTHDAY=5');
  assert.equal(monthly(31), 'FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1');
});
test('a reminder is a file every calendar can read', () => {
  const day = calendarText({ id: 'a', day: '2027-01-01', rule: monthly(1), title: 'Move ₹17,000; then spend' }, 0).split('\r\n');
  assert.ok(day.includes('DTSTART;VALUE=DATE:20270101') && day.includes('DTEND;VALUE=DATE:20270102') && day.includes('RRULE:FREQ=MONTHLY;BYMONTHDAY=1') && day.includes('SUMMARY:Move ₹17\\,000\\; then spend'));
  assert.ok(calendarText({ id: 'b', at: Date.parse('2026-12-27T09:30:00Z'), title: 'Decide' }, 0).includes('DTSTART:20261227T093000Z'));
});
test('only what you skipped counts as kept', () => assert.deepEqual(waitTotals([{ amount: 24990, currency: 'INR', done: 'skipped' }, { amount: 100, currency: 'INR', done: 'bought' }, { amount: 5, currency: 'INR' }, { amount: 10.5, currency: 'USD', done: 'skipped' }]), { INR: { kept: 24990, count: 1 }, USD: { kept: 10.5, count: 1 } }));
