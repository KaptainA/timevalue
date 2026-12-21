# TimeValue

What does it really cost you? TimeValue turns what you pay into a cost per day, per hour or per use, so you can be honest with yourself about value. It shows numbers, never verdicts.

Tabs: subscriptions, bills and services (with Australian bill presets such as electricity daily charges), appliances, clothes and shoes, and games and hobbies. Items you add are coloured blue (lower cost per day) to red (higher), relative to each other.

V2 also adds tags with a filter and totals, "Show working" for every result, side-by-side compare, currency conversion with a rate you type, and edit/recalculate for list items.

## Use it

- **Online:** open the GitHub Pages link for this repo.
- **Offline:** download `timevalue-portable.html` and double-click it. It's one file with everything inside.

## Develop

- `node --test` runs the formula checks in `calc.test.js`.
- `sh build-portable.sh` rebuilds `timevalue-portable.html` after you change `index.html` or `calc.js`.

Nothing is saved: the list clears when you close the page.
