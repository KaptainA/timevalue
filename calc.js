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
    if (v < 0.1) return `${(v * 100).toFixed(1)}c`;
    return '$' + v.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  const Calc = { subscription, bill, appliance, hobby, allTags, hasTag, colourPositions, colourFor, money, PERIODS_PER_YEAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = Calc;
  else root.Calc = Calc;
})(this);
