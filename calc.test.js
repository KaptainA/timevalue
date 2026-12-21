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

test('electricity: 110c/day, 1,000 kWh a quarter at 30c', () => {
  const r = C.bill({ period: 'quarter', dailyCharge: 1.1, usage: 1000, rate: 0.3 });
  assert.strictEqual(cents(r.perYear), 1601.5);
  assert.strictEqual(cents(r.perDay), 4.39);
  assert.strictEqual(Math.round(r.dailyChargeShare * 100), 25);
});

test('electricity with 500 kWh exported at 5c is 1,501.50 a year', () => {
  assert.strictEqual(cents(C.bill({ period: 'quarter', dailyCharge: 1.1, usage: 1000, rate: 0.3, credit: 500 * 0.05 }).perYear), 1501.5);
});

test('water: 80 fixed + 40 kL at 3.20 a quarter is 832 a year', () => {
  assert.strictEqual(cents(C.bill({ period: 'quarter', fixed: 80, usage: 40, rate: 3.2 }).perYear), 832);
});

test('simple bill: 90 a month is 1,080 a year, no daily share', () => {
  const r = C.bill({ amount: 90, period: 'month' });
  assert.strictEqual(r.perYear, 1080);
  assert.strictEqual(r.dailyChargeShare, null);
});

test('tags match ignoring case, first spelling kept', () => {
  const items = [{ tags: ['gym'] }, { tags: ['Gym', 'Fitness'] }, {}];
  assert.deepStrictEqual(C.allTags(items), ['Fitness', 'gym']);
  assert.ok(C.hasTag(items[1], 'GYM'));
  assert.ok(!C.hasTag(items[2], 'gym'));
});

test('hobby: 600 spent over 300 hours since 100 days ago', () => {
  const r = C.hobby({ spent: 600, hours: 300, since: '2026-09-09' }, new Date(2026, 11, 18));
  assert.strictEqual(r.days, 100);
  assert.strictEqual(r.perHour, 2);
  assert.strictEqual(r.perDay, 6);
});

test('hobby: needs spend and a start date not in the future', () => {
  const today = new Date(2026, 11, 18);
  assert.strictEqual(C.hobby({ spent: 0, since: '2026-01-01' }, today), null);
  assert.strictEqual(C.hobby({ spent: 50 }, today), null);
  assert.strictEqual(C.hobby({ spent: 50, since: '2027-01-01' }, today), null);
  assert.strictEqual(C.hobby({ spent: 50, since: '2026-12-01' }, today).perHour, null);
});

test('clothes reuse the appliance maths: 150 shoes, 5 wears a week, 2 years', () => {
  assert.strictEqual(cents(C.appliance({ price: 150, lifeYears: 2, usesPerWeek: 5 }).perUse), 0.29);
});
