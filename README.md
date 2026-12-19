# The Bakery Shop — Sales Dashboard

<img src="public/logo.svg" alt="The Bakery Shop logo" width="200">

A mobile-first dashboard that shows The Bakery Shop's sales at a glance: how
much was sold today, what sells best, and when the shop is busiest. It uses
the bakery's logo and a color scheme taken from it.

The full design is in [spec.md](spec.md). Working rules are in
[practice.md](practice.md).

## Features

- **Today at a glance**: KPI cards for revenue, orders, average ticket and
  items sold, each compared with the same day last week.
- **Sales by hour**: bar chart from 6 am to 8 pm with the current hour
  highlighted.
- **Top 5 products** and **sales by category** (Bread, Pastry, Cakes, Drinks,
  Other).
- **Low stock** list for items below their reorder level.
- **Large buttons**: 56 px primary buttons in a bottom action bar (Record
  sale, Export, Refresh) that stays clear of chat or reply bars.
- **Mobile friendly**: one column on phones, wider layouts on tablet and
  desktop, no sideways scrolling.
- **Brand colors**: espresso, brown, caramel, croissant and cream from the
  logo, plus a complementary teal accent, all checked for readable contrast.

## Status

Spec stage. The spec and brand assets are done; the app is not built yet.

## Repository

| Path | What it is |
| --- | --- |
| `spec.md` | Dashboard specification |
| `practice.md` | Working practices |
| `public/logo.svg` | Logo (vector) |
| `public/logo.png` | Logo (original image) |
