import test from 'node:test';
import assert from 'node:assert/strict';
import { split, corrected } from '../public/js/split.js';
import { check } from '../public/js/check.js';
import { PAPER } from './fixtures.js';

const sum = (a) => Math.round(a.reduce((x, y) => x + y, 0) * 100) / 100;

test('even shares always add up to the total', () => {
  assert.deepEqual(split({ total: 100, items: [100], people: 3 }), [33.34, 33.33, 33.33]);
  for (let n = 1; n < 9; n++) assert.equal(sum(split({ total: 2058.25, items: [1, 2, 3], people: n })), 2058.25);
});
test('people pay for what they had, with tax and tip in proportion', () => {
  assert.deepEqual(split({ total: 110, items: [60, 40], eaters: [[0], [1]], people: 2 }), [66, 44]);
  assert.deepEqual(split({ total: 110, items: [60, 40], eaters: [[0], []], people: 2 }), [88, 22]);
  assert.deepEqual(split({ total: 50, items: [50], eaters: [[1]], people: 3 }), [0, 50, 0]);
});
test('fixed problems come off the lines they were on', () => {
  const { bill } = PAPER.mumbai;
  const { flags } = check(bill);
  assert.deepEqual(corrected(bill, flags, true), [640, 360, 260, 360, 70, 270, 0]);
  assert.equal(corrected(bill, flags, false)[6], 70);
});
