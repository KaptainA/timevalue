# TimeValue

What does it really cost you? TimeValue turns what you pay into a cost per day, per hour or per use, so you can be honest with yourself about value. It shows numbers, never verdicts.

V1 covers subscriptions, bills and services, and appliances. Items you add are coloured blue (lower cost per day) to red (higher), relative to each other.

## Use it

- **Online:** open the GitHub Pages link for this repo.
- **Offline:** download `timevalue-portable.html` and double-click it. It's one file with everything inside.

## Develop

- `node --test` runs the formula checks in `calc.test.js`.
- `sh build-portable.sh` rebuilds `timevalue-portable.html` after you change `index.html` or `calc.js`.

Nothing is saved: the list clears when you close the page.
