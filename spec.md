# Bakery Sales Dashboard — Spec

A single-page dashboard that shows a bakery's sales at a glance. It is built
mobile first, uses large touch targets, and takes its look from the bakery
logo and the colors that complement it.

## Prompt

> You **must** feature the logo and a complementary color scheme.

This is a hard requirement: a build that does not show the logo
(`public/logo.svg`) or that uses colors outside the tokens in section 2.2
does not pass review.

## 1. Goals

- Let the owner see today's sales, the best sellers and the busiest hours in
  under 10 seconds, on a phone, standing at the counter.
- Make every action reachable with one thumb, including when a chat or
  reply bar is pinned to the bottom of the screen.
- Feel like the bakery's own product: logo in the header, brand colors
  throughout.

## 2. Brand

### 2.1 Logo

| Item | Rule |
| --- | --- |
| Logo | "The Bakery Shop · Fresh & Delicious · Est. 2022", round badge with a croissant |
| File | `public/logo.svg` (traced vector, 617 × 497 viewBox scale); PNG fallback `public/logo.png` |
| Header placement | Top left, 40 px tall on mobile, 48 px on tablet and desktop |
| Clear space | At least half the logo's height on every side |
| Favicon / app icon | Square crop of the logo mark, 32 px and 192 px |
| Empty and loading states | Logo mark at 30% opacity above the message |
| Alt text | "The Bakery Shop logo" |

The logo is never stretched, recolored or placed on a busy background. It
sits on a light surface (`--surface` or white); the header is light so the
full-color logo always reads well. The dark brand color is used for the
header's bottom border and title text instead of a dark header fill.

### 2.2 Color tokens

All brand colors are sampled from the logo. The accent is the complement of
the croissant orange (hue ≈ 22° → ≈ 200°), so it stands out against the
browns without clashing.

| Token | Value | Source in logo | Role |
| --- | --- | --- | --- |
| `--brand-espresso` | `#442A16` | "Shop", "The", outer ring | Header title, pressed buttons, headings |
| `--brand-primary` | `#744922` | Inner ring, shadow of "Bakery" | Primary buttons, active tab |
| `--brand-caramel` | `#B47D4D` | Gradient of "Bakery", thin ring | Secondary chart series, dividers |
| `--brand-croissant` | `#CB7641` | Croissant crust | Highlights, "now" hour bar, first chart series |
| `--brand-butter` | `#E8D9CA` | Croissant highlights, text shadow | Chips, selected rows, skeletons |
| `--surface` | `#FBF7F0` | Logo's cream background | Page background |
| `--surface-card` | `#FFFFFF` | — | Cards |
| `--brand-accent` | `#2A6F8A` | Complement of croissant | Links, secondary buttons, focus ring |
| `--ink` | `#2B1A10` | Darkened espresso | Body text |
| `--ink-muted` | `#7A5A40` | Lightened brown | Labels, captions |
| `--good` | `#23723A` | — | Up vs. last period |
| `--bad` | `#C4402F` | — | Down vs. last period, stock-out |

Checked contrast (WCAG AA needs 4.5:1 for text):

| Pair | Ratio |
| --- | --- |
| White on `--brand-primary` | 7.7 : 1 |
| White on `--brand-espresso` | 13.2 : 1 |
| White on `--brand-accent` | 5.6 : 1 |
| `--brand-accent` on `--surface` | 5.3 : 1 |
| `--ink-muted` on `--surface` | 5.9 : 1 |
| `--ink` on `--surface` | 15.6 : 1 |
| White on `--brand-croissant` | 3.4 : 1 (fails for text: use for fills only) |

Rules:

- Text on `--brand-primary` is white. `--brand-croissant` and
  `--brand-caramel` are fills and chart colors only, never behind small text.
- Charts use `--brand-croissant`, `--brand-primary`, `--brand-accent`, `--brand-caramel` in that
  fixed order, then neutral greys. A product always keeps the same color.
- Up/down is never shown by color alone: pair it with an arrow and a sign.

## 3. Layout

### 3.1 Mobile first (base: 360–599 px)

One column, in this order:

1. **Header**: logo, bakery name, date picker ("Today" by default).
2. **KPI cards** in a 2 × 2 grid: Revenue, Orders, Average ticket, Items sold.
   Each card shows the value, the change vs. the same day last week, and a
   small sparkline.
3. **Sales by hour**: bar chart, 6 am to 8 pm, the current hour highlighted
   with `--brand-croissant` (other hours in `--brand-caramel`).
4. **Top 5 products**: horizontal bars with name, units and revenue.
5. **Sales by category**: Bread, Pastry, Cakes, Drinks, Other, as a ranked bar
   list (not a pie).
6. **Low stock**: list of items under their reorder level, in `--bad`.
7. **Bottom action bar** (see 4.2).

Charts are full width and scroll vertically with the page; nothing scrolls
sideways. Tables become stacked cards below 600 px.

### 3.2 Tablet (600–1023 px)

KPI cards in one row of 4. Sales by hour and Top 5 sit side by side.

### 3.3 Desktop (1024 px and up)

Max content width 1200 px, centered. A 12-column grid: KPIs across the top,
Sales by hour (8 cols) next to Top 5 (4 cols), then Category and Low stock
side by side.

## 4. Buttons and touch targets

### 4.1 Size

| Element | Minimum size |
| --- | --- |
| Primary button | 56 px tall, full width on mobile, 16 px corner radius, 18 px semibold label |
| Secondary button | 48 px tall |
| Any tappable item (chips, list rows, icons) | 48 × 48 px hit area |
| Space between tappable items | 8 px |

Primary buttons use `--brand-primary` with white text; secondary buttons use
a 2 px `--brand-accent` outline. Every button has a visible focus ring
(3 px `--brand-accent`) and a pressed state (`--brand-espresso`).

### 4.2 Bottom action bar and overlapping chat bars

The main actions sit in a sticky bottom bar on mobile:

- **Record sale** (primary, large)
- **Export** (secondary)
- **Refresh** (icon button, 48 × 48)

Host apps and chat widgets often pin their own bar to the bottom of the
screen (for example a "Start a side chat | Reply" bar), which can partly cover
a large button. To keep buttons fully visible and tappable:

- The action bar sits above the device safe area:
  `padding-bottom: calc(16px + env(safe-area-inset-bottom))`.
- An extra offset token `--overlay-offset` (default `0px`, set to `72px` when
  embedded under a chat bar) is added to that padding.
- The page content gets bottom padding equal to the action bar's height plus
  `--overlay-offset`, so the last card is never hidden.
- The label and icon of every button stay inside its central 80%, so a
  partial overlap never hides what the button says.
- QA check: at 360 × 640 with a 72 px overlay, every button is at least
  90% visible and its center point is tappable.

## 5. Data

### 5.1 Model

```ts
type Product = { id: string; name: string; category: 'Bread' | 'Pastry' | 'Cakes' | 'Drinks' | 'Other'; price: number; reorderLevel: number; stock: number };
type Sale    = { id: string; timestamp: string; items: { productId: string; qty: number; unitPrice: number }[]; total: number };
```

### 5.2 Metrics

| Metric | Formula |
| --- | --- |
| Revenue | Sum of `total` for the selected day |
| Orders | Count of sales |
| Average ticket | Revenue ÷ Orders |
| Items sold | Sum of `qty` |
| Change | (Selected day − same weekday last week) ÷ same weekday last week |

Until a real database is connected (section 9), the app uses seeded sample data
(30 days, about 150 orders a day, with a morning and a lunch peak).

## 6. States

- **Loading**: skeleton cards in `--surface-card` with a soft shimmer.
- **Empty day**: logo mark, "No sales recorded for this day", and the
  Record sale button.
- **Error**: short message plus a Retry button (48 px tall).

## 7. Accessibility

- WCAG 2.2 AA contrast for all text and chart labels.
- Every chart has a text summary ("Busiest hour: 8 am, $412").
- Works with system font size up to 200% without clipping.
- Respects `prefers-reduced-motion`.

## 8. Acceptance criteria

- [ ] Logo appears in the header and as the favicon.
- [ ] All colors come from the tokens in 2.2; no stray hex values in code.
- [ ] No horizontal scrolling at 360 px wide.
- [ ] Primary buttons are at least 56 px tall; all tap targets at least 48 px.
- [ ] With a 72 px bottom overlay, every button stays at least 90% visible.
- [ ] Lighthouse mobile scores: Accessibility ≥ 95, Performance ≥ 90.

## 9. Database connection (plan)

Status: **planned, not built**. The app still runs on the sample data of 5.2.

### 9.1 Goal

Sales, products and stock live in one shared database, so every phone or
tablet in the shop sees the same numbers. At present, recorded sales stay on one
device (localStorage) and are lost if the browser data is cleared.

### 9.2 Platform

| Option | For | Against |
| --- | --- | --- |
| **Supabase** (hosted Postgres, login, API) — recommended | Works from the static GitHub Pages site with no server of our own; SQL fits the totals and rankings | Free projects pause after 1 week of inactivity and have no backups |
| Firebase (Firestore) | Also works without a server; built-in offline cache | Document database, weaker for totals and rankings |
| Own API (for example Cloudflare Workers + D1) | Full control | Server code, login and security to write and maintain |

Cost: start on the Free plan (500 MB database, 2 active projects) while
building. Before the shop depends on it, either move to Pro (from $25 a month,
daily backups kept 7 days, no pausing) or stay on Free and schedule our own
export. At about 150 orders a day (about 55,000 a year), 500 MB is enough for
several years (estimate).

### 9.3 Architecture

```
Browser (GitHub Pages, static) ──HTTPS──> Supabase: Auth + API ──> Postgres
```

Hosting stays on GitHub Pages and there is still no build step. The page
loads a pinned version of `supabase-js`.

### 9.4 Tables

| Table | Columns | Notes |
| --- | --- | --- |
| `products` | `id` text PK, `name`, `category`, `price` numeric(10,2), `reorder_level` int, `stock` int, `active` bool | `category` is one of the five in 5.1. Products are deactivated, never deleted, so old sales keep their names |
| `sales` | `id` uuid PK, `sold_at` timestamptz, `total` numeric(10,2), `created_by` uuid | Index on `sold_at`. The device creates `id`, so a retry cannot save the sale twice |
| `sale_items` | `sale_id` FK, `product_id` FK, `qty` int > 0, `unit_price` numeric(10,2) | PK (`sale_id`, `product_id`). Keeps the price at the time of sale |
| `members` | `user_id` FK to the login user, `role`: `owner` or `staff` | Who may see and record sales |
| `settings` | `timezone` | One row. "Today" and the hours of 3.1 follow the shop's time zone, not the device's |

Schema changes are SQL files in `supabase/migrations/`. The product list in
`js/data.js` becomes the first seed. Sample sales are **not** loaded into the
real database.

### 9.5 Reading and writing

The page calls database functions rather than downloading raw sales. The API
returns at most 1,000 rows per request by default, and 7 days of sales are
already more than that.

| Function | Returns or does |
| --- | --- |
| `dashboard_day(day, until)` | KPIs, the same weekday last week (cut at `until` for today), 7-day sparklines, sales by hour, top 5, categories, low stock |
| `record_sale(id, product_id, qty)` | In one transaction: takes the price from `products`, inserts the sale and its item, lowers `stock` |
| `export_day(day)` | The CSV rows of one day, paged if needed |

The metrics keep the formulas of 5.2. Stock may go below 0 (the count can be
wrong, the sale still happened) and then shows as "Out of stock". Restocking
and price changes are done in the Supabase table editor in the first version.

### 9.6 Login and security

The repository and the site are public, so the data must be protected in the
database itself:

- Email and password login. **Public sign-up is turned off**; the owner
  creates the accounts.
- Row Level Security on every table. Only signed-in users listed in `members`
  can read. Visitors who are not signed in get nothing.
- No direct insert or update on the tables from the page; sales go only
  through `record_sale`, which checks membership.
- The page holds only the project URL and the **publishable** key
  (`js/config.js`). The **secret** key is never put in the repository or the
  page.

### 9.7 App changes

- A data layer (`js/store.js`) replaces direct use of `window.BakeryData`.
  Its calls are asynchronous and use the loading and error states of section 6.
- A sign-in screen with the logo and the tokens of 2.2, and a sign-out button.
- Without `js/config.js` the app runs in **demo mode** on sample data, marked
  as such. With it, a database failure shows the error state and never falls
  back to sample data.
- No connection: "Record sale" shows an error, keeps the form open and can be
  retried. An offline queue is out of scope for the first version, as are live
  updates (the Refresh button stays).
- Sales already saved in localStorage are test data and are not moved.

### 9.8 Stages

Each stage is its own branch and pull request.

1. Schema, security rules, product seed and database tests.
2. Sign-in and sign-out.
3. Dashboard reads from the database.
4. Record sale and Export use the database.
5. Turn it on for the live site; update the README; set up backups.

Before stage 2, the owner creates the Supabase project and the user accounts,
and provides the project URL and publishable key.

### 9.9 Acceptance criteria

- [ ] A sale recorded on one device appears on another after Refresh.
- [ ] A signed-out visitor can read and write nothing, also by calling the API
      directly.
- [ ] A signed-in user who is not in `members` sees no data.
- [ ] Sending the same sale twice saves it once.
- [ ] Totals for a test day match a hand-checked sum.
- [ ] No secret key in the repository or its history.

### 9.10 Decisions and open questions

Decided (2026-12-22):

- The shop has no point-of-sale system, so "Record sale" is the only source of
  sales.
- Everyone signs in: the owner and the staff, each with their own account.
  Both roles can see the dashboard and record sales.

Open:

- Free plan with our own export, or Pro, once real sales are stored?
