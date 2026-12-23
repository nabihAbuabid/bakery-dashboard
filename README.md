# The Bakery Shop — Sales Dashboard

<img src="public/logo.svg" alt="The Bakery Shop logo" width="200">

A mobile-first dashboard that shows The Bakery Shop's sales at a glance: how
much was sold today, what sells best, and when the shop is busiest. It uses
the bakery's logo and a color scheme taken from it.

The full design is in [spec.md](spec.md). Working rules are in
[practice.md](practice.md).

## Live dashboard

https://nabihabuabid.github.io/bakery-dashboard/

It is published with GitHub Pages by the workflow in
`.github/workflows/pages.yml` every time `main` changes.

## Features

- **Pick a day**: date picker in the header shows today by default and any
  of the last 30 days.
- **Today at a glance**: KPI cards for revenue, orders, average ticket and
  items sold, each compared with the same day last week (for today, with last
  week by the same time), plus a 7-day sparkline.
- **Sales by hour**: bar chart from 6 am to 8 pm with the current hour
  highlighted and the busiest hour labelled.
- **Top 5 products** and **sales by category** (Bread, Pastry, Cakes, Drinks,
  Other) as ranked bars. A product always keeps the same color.
- **Low stock** list for items below their reorder level right now.
- **Products**: a second view (the "Products" tab) lists every product in the
  database with category, price, stock, reorder level, units sold and status,
  with search by name or SKU and a category filter.
- **Currency symbols**: a third view (the "Currency symbols" tab) lists the
  world's currencies with code and symbol, with search by code or name. The
  list comes from [Fixer](https://fixer.io/) through the Worker and needs the
  Worker secret `FIXER_API_KEY`.
- **Record sale**: pick a product and quantity; the sale is added to today's
  numbers and saved on the device (localStorage).
- **Export**: downloads the selected day's sales as a CSV file.
- **Refresh**: reloads the numbers.
- **Large buttons**: 56 px primary buttons in a bottom action bar (Record
  sale, Export, Refresh) that stays clear of chat or reply bars. When the page
  is embedded in a frame, or opened with `?overlay=72`, the bar moves up by
  72 px.
- **Loading, empty and error states** with the logo mark.
- **Mobile friendly**: one column on phones, wider layouts on tablet and
  desktop, no sideways scrolling.
- **Brand colors**: espresso, brown, caramel, croissant and cream from the
  logo, plus a complementary teal accent, all checked for readable contrast.
- **Shared database (Airtable)**: sales, prices and stock come from Airtable,
  so all devices see the same numbers.
- **Sign-in**: the owner and staff sign in with their own username and
  password.
- **Demo mode**: with no API address set, 30 days of seeded sample sales (about
  150 orders a day, with a morning and a lunch peak).

## Status

Static site (HTML, CSS and plain JavaScript, no build step), connected to
Airtable through a Cloudflare Worker. Setup is described in
[spec.md](spec.md), section 9.8.

## Run it locally

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Tests

```sh
node --test worker/test/*.test.js
```

## Repository

| Path | What it is |
| --- | --- |
| `index.html` | The dashboard page |
| `css/styles.css` | Styles and color tokens |
| `js/data.js` | Sample sales data and recorded sales |
| `js/app.js` | Metrics, charts and actions |
| `js/store.js`, `js/config.js` | Database data layer and the API address |
| `password.html`, `js/password-hash.js` | Creates password hashes for staff accounts |
| `worker/`, `wrangler.toml` | Cloudflare Worker between the page and Airtable, with tests |
| `.github/workflows/pages.yml` | GitHub Pages deployment |
| `spec.md` | Dashboard specification |
| `practice.md` | Working practices |
| `public/logo.svg` | Logo (vector) |
| `public/logo.png` | Logo (original image) |
| `public/logo-header.webp`, `public/logo-mark.webp` | Small logo images used by the page |
| `public/icons/` | Favicon and app icons (square crop of the logo) |
