// TimeValue formulas and colour logic. No DOM here, so it can be tested in Node.
(function (root) {
  const PERIODS_PER_YEAR = { week: 52, month: 12, quarter: 4, year: 1 };
  const DAYS_PER_YEAR = 365;
  const MS_PER_DAY = 86400000;

  const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
  const positive = (v) => Number.isFinite(v) && v > 0;
  const people = (v) => (Number.isFinite(num(v)) && num(v) >= 1 ? Math.floor(num(v)) : 1);

  function yearlyFromPrice(price, period) {
    return num(price) * (PERIODS_PER_YEAR[period] || NaN);
  }

  // Each calculator returns null when the main input is missing or invalid.
  function subscription({ price, period, people: p, hoursPerWeek }) {
    const year = yearlyFromPrice(price, period);
    if (!positive(year)) return null;
    const hours = num(hoursPerWeek) * 52;
    return {
      perYear: year,
      perMonth: year / 12,
      perDay: year / DAYS_PER_YEAR,
      perPersonYear: year / people(p),
      perHour: positive(hours) ? year / hours : null,
    };
  }

  // Any bill: daily charge x 365 + (fixed + usage x rate - credit) x bills per year. All values in dollars.
  function bill({ amount, period, people: p, dailyCharge, fixed, usage, rate, credit }) {
    const z = (v) => (Number.isFinite(num(v)) ? num(v) : 0);
    const perBill = z(amount) + z(fixed) + z(usage) * z(rate) - z(credit);
    const daily = z(dailyCharge) * DAYS_PER_YEAR;
    const year = daily + perBill * (PERIODS_PER_YEAR[period] || NaN);
    if (!positive(year)) return null;
    const perDay = year / DAYS_PER_YEAR;
    return {
      perYear: year, perMonth: year / 12, perDay, perPersonDay: perDay / people(p),
      dailyChargeYear: daily > 0 ? daily : null, dailyChargeShare: daily > 0 ? daily / year : null,
    };
  }

  // Unique tags across items, matched ignoring case, first spelling kept, sorted.
  function allTags(items) {
    const seen = new Map();
    for (const it of items) for (const t of it.tags || []) if (!seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t);
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }
  const hasTag = (item, tag) => (item.tags || []).some((t) => t.toLowerCase() === tag.toLowerCase());

  // Cars: running (fuel or charging) + yearly costs + ownership (price - resale) / years.
  // EV: consumption is kWh/100km, price is home $/kWh, blended with a public charger share.
  function car({ fuel, kmPerYear, consumption, fuelPrice, publicShare, publicRate, rego, insurance, servicing, tyres, price, resale, years, leaseYear }) {
    const z = (v) => (Number.isFinite(num(v)) ? num(v) : 0);
    const km = num(kmPerYear);
    if (!positive(km)) return null;
    const share = fuel === 'ev' ? Math.min(100, Math.max(0, z(publicShare))) / 100 : 0;
    const energyPrice = z(fuelPrice) * (1 - share) + z(publicRate) * share;
    const runningYear = (km / 100) * z(consumption) * energyPrice;
    const fixedYear = z(rego) + z(insurance) + z(servicing) + z(tyres);
    const ownYear = leaseYear !== undefined ? leaseYear
      : positive(num(price)) && positive(num(years)) ? (num(price) - z(resale)) / num(years) : 0;
    const year = runningYear + fixedYear + ownYear;
    if (!positive(year)) return null;
    return {
      perYear: year, perMonth: year / 12, perDay: year / DAYS_PER_YEAR, perKm: year / km,
      runningYear, runningPerKm: runningYear / km, energyPrice, fixedYear, ownYear,
    };
  }

  // Australian resident tax for 2026-27 (ATO) plus the 2% Medicare levy.
  // shortcut: no offsets, Medicare low-income reduction or surcharge; fine for incomes above ~$45k, add them if lower incomes matter.
  const BRACKETS = [[18200, 0], [45000, 0.15], [135000, 0.3], [190000, 0.37], [Infinity, 0.45]];
  function incomeTax(income) {
    let tax = 0, from = 0;
    for (const [to, rate] of BRACKETS) { if (income > from) tax += (Math.min(income, to) - from) * rate; from = to; }
    return tax + Math.max(0, income) * 0.02;
  }

  // Novated lease: pre-tax payments lower your tax. fbtRate is the FBT statutory rate:
  // 0 for an exempt EV, 0.15 with the 25% EV discount, 0.2 otherwise. A post-tax payment of
  // fbtRate x car price a year (employee contribution) is the usual way to cancel the FBT.
  const PAYS_PER_YEAR = { week: 52, fortnight: 26, month: 12 };
  function novatedLease({ salary, preTax, payFreq, postTax, fbtRate, price, termYears, residual }) {
    const sal = num(salary), pays = PAYS_PER_YEAR[payFreq] || NaN, pre = num(preTax) * pays;
    if (!positive(sal) || !positive(pre) || pre > sal) return null;
    const z = (v) => (Number.isFinite(num(v)) ? num(v) : 0);
    const ecmEstimate = z(fbtRate) * z(price);
    const post = positive(num(postTax)) ? num(postTax) * pays : ecmEstimate;
    const taxSaved = incomeTax(sal) - incomeTax(sal - pre);
    const realYear = pre + post - taxSaved;
    const term = z(termYears);
    return { preYear: pre, postYear: post, ecmEstimate, taxSaved, realYear, term,
      termTotal: term > 0 ? realYear * term : null, residual: z(residual),
      totalToOwn: term > 0 ? realYear * term + z(residual) : null };
  }

  // Payback: up-front cost less rebate, paid back by a yearly saving. Solar saving can be
  // worked out from kWh used at home x your rate + kWh exported x feed-in rate.
  // Typical solar output, kWh per kW of panels per day (approximate yearly averages by capital city).
  const SOLAR_YIELD = { Brisbane: 4.2, Sydney: 3.9, Melbourne: 3.6, Adelaide: 4.2, Perth: 4.4, Hobart: 3.5, Darwin: 4.4, Canberra: 4.3 };
  function payback({ cost, rebate, saving, selfUsed, powerRate, exported, feedIn, lifeYears, boughtOn, systemKw, city, selfShare }) {
    const z = (v) => (Number.isFinite(num(v)) ? num(v) : 0);
    const net = z(cost) - z(rebate), life = num(lifeYears);
    // System size + city estimates the kWh, split by the share used at home (default 30%).
    let generated = null;
    if (positive(num(systemKw)) && SOLAR_YIELD[city] && !z(selfUsed) && !z(exported)) {
      generated = num(systemKw) * SOLAR_YIELD[city] * DAYS_PER_YEAR;
      const share = selfShare === '' || selfShare === undefined ? 0.3 : Math.min(100, Math.max(0, z(selfShare))) / 100;
      selfUsed = generated * share; exported = generated - selfUsed;
    }
    const fromSolar = !positive(num(saving));
    const year = fromSolar ? z(selfUsed) * z(powerRate) + z(exported) * z(feedIn) : num(saving);
    if (!positive(net) || !positive(year) || !positive(life)) return null;
    const years = net / year;
    let paidBackOn = null;
    if (boughtOn) { paidBackOn = new Date(boughtOn); paidBackOn.setDate(paidBackOn.getDate() + Math.round(years * 365.25)); }
    return { net, fromSolar, generated, selfUsed: z(selfUsed), exported: z(exported), savingYear: year, savingDay: year / DAYS_PER_YEAR, years, paidBackOn,
      perYear: net / life, perDay: net / (life * DAYS_PER_YEAR), lifeGain: year * life - net };
  }

  // Deals on a recurring cost, averaged over 1 or 2 years so short offers count honestly.
  // introPrice is per billing period; bundle is a discount per month; credit is one-off.
  function deal(perYear, { period, introPrice, introMonths, credit, bundle, overYears }) {
    const z = (v) => (Number.isFinite(num(v)) ? Math.max(0, num(v)) : 0);
    const yrs = num(overYears) === 2 ? 2 : 1;
    const months = Math.min(z(introMonths), yrs * 12);
    const introMonthly = num(introPrice) >= 0 && introPrice !== '' && introPrice !== undefined
      ? num(introPrice) * (PERIODS_PER_YEAR[period] || NaN) / 12 : perYear / 12;
    const introSaving = months * (perYear / 12 - introMonthly);
    const total = perYear * yrs - introSaving - z(credit) - z(bundle) * 12 * yrs;
    if (!(introSaving || z(credit) || z(bundle))) return null; // no deal entered
    return { yrs, months, introSaving, credit: z(credit), bundleTotal: z(bundle) * 12 * yrs, total, avgYear: total / yrs, factor: total / yrs / perYear };
  }

  // Power use: kWh a year from the label, or watts x hours on per day.
  function runningCost({ kwhPerYear, watts, hoursPerDay, powerRate }) {
    const kwh = positive(num(kwhPerYear)) ? num(kwhPerYear) : (num(watts) * num(hoursPerDay) * DAYS_PER_YEAR) / 1000;
    if (!positive(kwh) || !positive(num(powerRate))) return null;
    const year = kwh * num(powerRate);
    return { kwh, perYear: year, perDay: year / DAYS_PER_YEAR };
  }

  function appliance({ price, lifeYears, usesPerWeek, boughtOn }, today = new Date()) {
    const pr = num(price), life = num(lifeYears);
    if (!positive(pr) || !positive(life)) return null;
    const uses = num(usesPerWeek) * 52 * life;
    let perDaySoFar = null;
    if (boughtOn) {
      const days = Math.floor((startOfDay(today) - startOfDay(new Date(boughtOn))) / MS_PER_DAY);
      if (days >= 0) perDaySoFar = pr / Math.max(1, days);
    }
    return {
      perYear: pr / life,
      perMonth: pr / life / 12,
      perDay: pr / (life * DAYS_PER_YEAR),
      perUse: positive(uses) ? pr / uses : null,
      perDaySoFar,
    };
  }

  // Games and hobbies: money already spent, looked at backwards.
  function hobby({ spent, hours, since }, today = new Date()) {
    const sp = num(spent);
    if (!positive(sp) || !since) return null;
    const days = Math.floor((startOfDay(today) - startOfDay(new Date(since))) / MS_PER_DAY);
    if (!(days >= 0)) return null;
    const perDay = sp / Math.max(1, days);
    return { spent: sp, days: Math.max(1, days), perDay, perYear: perDay * DAYS_PER_YEAR, perHour: positive(num(hours)) ? sp / num(hours) : null };
  }

  function startOfDay(d) {
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }

  // Position 0..1 on a log scale relative to the other items; null = neutral.
  function colourPositions(perDayList) {
    const logs = perDayList.filter((v) => v > 0).map(Math.log);
    const min = Math.min(...logs), max = Math.max(...logs);
    if (perDayList.length < 2 || !(max > min)) return perDayList.map(() => null);
    return perDayList.map((v) => (v > 0 ? (Math.log(v) - min) / (max - min) : 0));
  }

  // Blue (hue 220) through purple to red (hue 360).
  function colourFor(pos) {
    if (pos === null) return 'hsl(0, 0%, 62%)';
    return `hsl(${Math.round(220 + pos * 140) % 360}, 70%, 50%)`;
  }

  function money(v) {
    if (v === null || !Number.isFinite(v)) return '—';
    if (v < 0) return '−' + money(-v);
    if (v < 0.1) return `${(v * 100).toFixed(1)}c`;
    return '$' + v.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  const Calc = { subscription, bill, appliance, hobby, car, runningCost, incomeTax, novatedLease, payback, deal, SOLAR_YIELD, allTags, hasTag, colourPositions, colourFor, money, PERIODS_PER_YEAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = Calc;
  else root.Calc = Calc;
})(this);
