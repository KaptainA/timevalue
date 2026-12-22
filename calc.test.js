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

// V3: cars and power
test('petrol car: 15,000 km at 7.5 L/100km and $2/L is $2,250 a year, 15c a km', () => {
  const r = C.car({ fuel: 'petrol', kmPerYear: 15000, consumption: 7.5, fuelPrice: 2 });
  assert.strictEqual(cents(r.runningYear), 2250);
  assert.strictEqual(cents(r.perKm), 0.15);
});

test('EV: 15,000 km at 16 kWh/100km, 30c home, 20% public at 60c', () => {
  const r = C.car({ fuel: 'ev', kmPerYear: 15000, consumption: 16, fuelPrice: 0.3, publicShare: 20, publicRate: 0.6 });
  assert.strictEqual(cents(r.energyPrice), 0.36);
  assert.strictEqual(cents(r.runningYear), 864);
});

test('car adds yearly costs and ownership: 45k, 15k resale, 6 years', () => {
  const r = C.car({ fuel: 'ev', kmPerYear: 10000, consumption: 16, fuelPrice: 0.3, rego: 800, insurance: 1200, price: 45000, resale: 15000, years: 6 });
  assert.strictEqual(r.ownYear, 5000);
  assert.strictEqual(r.fixedYear, 2000);
  assert.strictEqual(cents(r.perYear), 7480);
});

test('petrol ignores public charging; car needs km', () => {
  assert.strictEqual(C.car({ fuel: 'petrol', kmPerYear: 10000, consumption: 8, fuelPrice: 2, publicShare: 50, publicRate: 9 }).energyPrice, 2);
  assert.strictEqual(C.car({ fuel: 'petrol', consumption: 8, fuelPrice: 2 }), null);
  assert.strictEqual(C.car({ fuel: 'petrol', kmPerYear: 10000 }), null);
});

test('running cost: 300 kWh a year at 30c is $90; 100 W for 24 h is 876 kWh', () => {
  assert.strictEqual(cents(C.runningCost({ kwhPerYear: 300, powerRate: 0.3 }).perYear), 90);
  assert.strictEqual(C.runningCost({ watts: 100, hoursPerDay: 24, powerRate: 0.3 }).kwh, 876);
  assert.strictEqual(C.runningCost({ kwhPerYear: 300 }), null);
});

test('2026-27 tax plus Medicare: $90,000 is $19,320', () => {
  assert.strictEqual(C.incomeTax(90000), 19320);
  assert.strictEqual(C.incomeTax(18000), 360);
});

test('novated EV lease: $90k salary, $550 a fortnight pre-tax, 5 years, $14k residual', () => {
  const r = C.novatedLease({ salary: 90000, preTax: 550, payFreq: 'fortnight', fbtRate: 0, termYears: 5, residual: 14000 });
  assert.strictEqual(r.preYear, 14300);
  assert.strictEqual(cents(r.taxSaved), 4576);
  assert.strictEqual(cents(r.realYear), 9724);
  assert.strictEqual(cents(r.totalToOwn), 62620);
});

test('lease that is not FBT exempt adds the post-tax payment estimate', () => {
  const r = C.novatedLease({ salary: 90000, preTax: 500, payFreq: 'fortnight', fbtRate: 0.2, price: 40000 });
  assert.strictEqual(r.postYear, 8000);
  assert.strictEqual(r.totalToOwn, null);
  assert.strictEqual(C.novatedLease({ salary: 10000, preTax: 550, payFreq: 'fortnight' }), null);
});

test('car uses the lease cost instead of price and resale', () => {
  const r = C.car({ fuel: 'ev', kmPerYear: 15000, consumption: 16, fuelPrice: 0.3, price: 50000, resale: 1, years: 5, leaseYear: 11000 });
  assert.strictEqual(r.ownYear, 11000);
});

// V3b: payback and deals
test('solar: 8,000 cost, 1,000 rebate, 3,000 kWh used at 30c + 4,000 exported at 5c', () => {
  const r = C.payback({ cost: 8000, rebate: 1000, selfUsed: 3000, powerRate: 0.3, exported: 4000, feedIn: 0.05, lifeYears: 25, boughtOn: '2024-01-01' });
  assert.strictEqual(r.savingYear, 1100);
  assert.strictEqual(cents(r.years), 6.36);
  assert.strictEqual(r.lifeGain, 20500);
  assert.strictEqual(r.paidBackOn.getFullYear(), 2030);
});

test('typed saving wins; payback needs cost, saving and life', () => {
  assert.strictEqual(C.payback({ cost: 2000, saving: 500, selfUsed: 9999, powerRate: 1, lifeYears: 10 }).years, 4);
  assert.strictEqual(C.payback({ cost: 2000, saving: 500 }), null);
  assert.strictEqual(C.payback({ cost: 2000, lifeYears: 10 }), null);
});

test('intro price: 80/month normally, 40/month for 6 months, over 1 year is 720', () => {
  const d = C.deal(960, { period: 'month', introPrice: 40, introMonths: 6, overYears: 1 });
  assert.strictEqual(d.total, 720);
  assert.strictEqual(d.factor, 0.75);
});

test('deal over 2 years with sign-up credit and bundle discount', () => {
  const d = C.deal(960, { period: 'month', credit: 100, bundle: 10, overYears: 2 });
  assert.strictEqual(d.total, 1920 - 100 - 240);
  assert.strictEqual(d.avgYear, 790);
  assert.strictEqual(C.deal(960, { period: 'month' }), null);
});

test('money shows negatives with a minus sign', () => {
  assert.strictEqual(C.money(-1500), '−$1,500.00');
});

test('solar estimate: 6.6 kW in Brisbane, 30% used at home', () => {
  const r = C.payback({ cost: 6000, systemKw: 6.6, city: 'Brisbane', powerRate: 0.3, feedIn: 0.05, lifeYears: 20 });
  assert.strictEqual(Math.round(r.generated), 10118);
  assert.strictEqual(Math.round(r.savingYear), Math.round(10117.8 * 0.3 * 0.3 + 10117.8 * 0.7 * 0.05));
});

test('typed kWh beats the solar estimate', () => {
  const r = C.payback({ cost: 6000, systemKw: 6.6, city: 'Brisbane', selfUsed: 1000, powerRate: 0.3, lifeYears: 20 });
  assert.strictEqual(r.generated, null);
  assert.strictEqual(r.savingYear, 300);
});
