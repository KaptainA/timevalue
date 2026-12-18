// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const C = require('./calc.js');

const cents = (v) => Math.round(v * 100) / 100;

test('$4,000 appliance over 3 years is $3.65 per day', () => {
  assert.strictEqual(cents(C.appliance({ price: 4000, lifeYears: 3 }).perDay), 3.65);
});

test('$33/month subscription, 4 hours a week is $1.90 per hour', () => {
  assert.strictEqual(cents(C.subscription({ price: 33, period: 'month', hoursPerWeek: 4 }).perHour), 1.9);
});

test('$33/month subscription shared by 2 is $198 per person per year', () => {
  assert.strictEqual(C.subscription({ price: 33, period: 'month', people: 2 }).perPersonYear, 198);
});

test('$450/quarter bill, 3 people is $1.64 per person per day', () => {
  assert.strictEqual(cents(C.bill({ amount: 450, period: 'quarter', people: 3 }).perPersonDay), 1.64);
});

test('$2,000 monitor bought 1,461 days ago is $1.37 per day so far', () => {
  const r = C.appliance({ price: 2000, lifeYears: 5, boughtOn: '2022-12-18' }, new Date(2026, 11, 18));
  assert.strictEqual(cents(r.perDaySoFar), 1.37);
});

test('future purchase date gives no so-far figure', () => {
  const r = C.appliance({ price: 100, lifeYears: 1, boughtOn: '2030-01-01' }, new Date(2026, 11, 18));
  assert.strictEqual(r.perDaySoFar, null);
});

test('zero, blank or negative price gives no result', () => {
  for (const price of [0, '', -5, 'abc']) {
    assert.strictEqual(C.subscription({ price, period: 'month' }), null);
    assert.strictEqual(C.bill({ amount: price, period: 'month' }), null);
    assert.strictEqual(C.appliance({ price, lifeYears: 3 }), null);
  }
});

test('missing hours or uses gives null, not Infinity', () => {
  assert.strictEqual(C.subscription({ price: 10, period: 'month' }).perHour, null);
  assert.strictEqual(C.appliance({ price: 10, lifeYears: 1, usesPerWeek: 0 }).perUse, null);
});

test('one item is neutral; cheapest is blue end, dearest red end', () => {
  assert.deepStrictEqual(C.colourPositions([5]), [null]);
  assert.deepStrictEqual(C.colourPositions([2, 2]), [null, null]);
  const p = C.colourPositions([0.1, 1, 10]);
  assert.strictEqual(p[0], 0);
  assert.strictEqual(p[2], 1);
  assert.ok(Math.abs(p[1] - 0.5) < 1e-9);
});

test('money formatting', () => {
  assert.strictEqual(C.money(0.042), '4.2c');
  assert.strictEqual(C.money(1234.5), '$1,234.50');
  assert.strictEqual(C.money(null), '—');
});

test('$4,000 TV over 3 years, 20 hours a week is $1.28 per hour', () => {
  assert.strictEqual(cents(C.appliance({ price: 4000, lifeYears: 3, usesPerWeek: 20 }).perUse), 1.28);
});
