# TimeValue

What does it really cost you? TimeValue turns what you pay into a cost per day, per hour or per use, so you can be honest with yourself about value. It shows numbers, never verdicts.

V1 covers subscriptions, bills and services, and appliances. V2 adds clothes, games and hobbies, tags, compare and show working. V3 adds cars (petrol, diesel, hybrid, EV, novated lease), appliance running cost, payback (solar, battery and more) and deals (intro prices, sign-up credit, bundles, cashback).

## Use it

- **Online:** https://kaptaina.github.io/timevalue/
- **Offline:** download `timevalue-portable.html` and double-click it. It's one file with everything inside.

## Develop

- `node --test` runs the formula checks in `calc.test.js`.
- `sh build-portable.sh` rebuilds `timevalue-portable.html` after you change `index.html` or `calc.js`.

Nothing is saved: the list clears when you close the page. The only internet lookup is the exchange rate: when you pick a currency other than AUD, the page asks [Frankfurter](https://frankfurter.dev) for today's rate. Only the currency code is sent. Offline, you type the rate yourself.
