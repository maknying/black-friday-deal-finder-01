# black-friday-deal-finder-01

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/maknying/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/maknying/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

DealHound is a Black Friday & Cyber Monday 2026 deal finder: 32 real deals from
Amazon, Best Buy, Walmart, Target and B&H Photo, each with its product, store,
store link, sale price, usual price, discount and the date its price was checked.
Search and filters by category, store and discount work, deals can be sorted by
biggest discount, biggest saving or lowest price, and every deal carries an honest
verdict — new low, strong price, or routine sale — with the evidence behind it.
The deepest cut on the page is flagged as the best deal right now, and a link
can open a pre-filtered view, for example `?cat=TVs&minoff=50`. Press `/` to
jump to the search box.

## What is inside

32 deals across 11 categories (Audio, Cleaning, Gaming, Kitchen, Laptops,
Phones, Smart Home, Tablets, Toys, TVs, Wearables) from 5 stores: Amazon,
Best Buy, Walmart, Target and B&H Photo. Total savings across the page:
$9,352.50 vs usual prices.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve `app/` with any static HTTP server.
The site is plain files under `app/` (no build step, no network requests at
runtime). `main.ts` hands the entry in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## How the deals were checked

Every price was read from a published Black Friday roundup (The Shortcut,
TradingView / Benzinga, Bob Vila, PEOPLE) or from the store's own product page
on 27–28 Nov 2026. The discount on each card is computed from the sale price and
the usual price. Where a "was" price is a store's comparable value or list price
rather than a recent selling price, the card says so.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ardy-t&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
