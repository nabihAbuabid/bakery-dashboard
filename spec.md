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

### 3.4 Products view

Two tabs under the header switch between **Sales** (3.1 to 3.3) and
**Products** (address `#products`). Products lists every product, including
ones no longer on sale: name, SKU, category, price, in stock, reorder level,
units sold in total and status (In stock, Low stock, Out of stock, On sale,
Not on sale). Stock is not counted for a reorder level of 0. The list is
sorted by category, then name, and can be searched by name or SKU and
filtered by category. Below 600 px each product is a card. The view is read
only, and the date picker and Export are hidden on it.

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

In demo mode (no API address, section 9), the app uses seeded sample data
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

## 9. Database connection (Airtable)

Status: **switched on**. `js/config.js` points the live site at the Worker
`https://bakery-dashboard.nabih-abuabid.workers.dev`. Section 9.8 lists the
setup, for reference or a fresh install.

### 9.1 Goal

Sales, products and stock live in one shared database, so every phone or
tablet in the shop sees the same numbers.

### 9.2 Architecture

```
Browser (GitHub Pages) ──HTTPS──> Cloudflare Worker ──token──> Airtable
```

Airtable is the database. An Airtable token gives full access to the data and
the site is public, so the page never talks to Airtable itself: a small
Cloudflare Worker (`worker/`) holds the token, checks the sign-in and is the
only reader and writer. The Cloudflare Free plan (100,000 requests a day) is
enough for this.

### 9.3 Airtable base

Base **The Bakery Shop - Sales** (`appfptQXvuWwraFaz`), workspace "My First
Workspace".

| Table | Fields | Notes |
| --- | --- | --- |
| `Sales` | `Sale ID`, `Sold at`, `Product` (link), `Quantity`, `Unit price`, `Total` (formula), `Recorded by` | One record per recorded sale. The price is copied at the time of sale |
| `Products` | `SKU`, `Name`, `Category`, `Price`, `Reorder level`, `Stock in`, `Active`, `Sold` (rollup), `In stock` (formula) | Seeded with the 17 products of `js/data.js`, with `Stock in` 0 |
| `Staff` | `Username`, `Password hash`, `Role` (`owner` or `staff`), `Active` | Who can sign in |

`In stock` = `Stock in` − `Sold`, computed by Airtable, so two sales at the
same moment cannot lose a count. To restock, add to `Stock in`. To stop
selling a product, uncheck `Active`. Do not delete sales or change a `SKU`,
and do not rename tables or fields: the Worker uses their names.

Sample sales are not loaded into Airtable.

### 9.4 API

| Request | Does |
| --- | --- |
| `POST /api/login` | Checks username and password, returns a session token valid 12 hours |
| `GET /api/products` | Products with price, stock and units sold |
| `GET /api/sales?from&to` | Sales in a range of up to 9 days, all pages |
| `POST /api/sales` | Records one sale with the price from `Products`; the same `id` sent twice saves once |

The page loads the selected day, the six days before it and the same weekday
last week, then computes the metrics of 5.2 as before. Days already loaded are
reused; Refresh reloads today. Days and hours follow the device's time zone.

### 9.5 Login and security

- Everyone signs in, owner and staff, each with their own account. Both roles
  can see the dashboard and record sales. There is no sign-up: the owner adds
  a row in `Staff`.
- Passwords are stored as salted PBKDF2 hashes, made on `password.html`
  (the password never leaves the browser). The iteration count is low to fit
  the Free Worker CPU limit, so passwords are at least 10 characters.
- After 5 wrong tries in 5 minutes a sign-in is slowed down (best effort).
- Unchecking `Active` blocks new sign-ins; an open session ends within 12
  hours. Changing `SESSION_SECRET` signs everyone out at once.
- `AIRTABLE_TOKEN` and `SESSION_SECRET` are Cloudflare secrets. They are never
  put in the repository or the page. The token needs only
  `data.records:read` and `data.records:write` on this one base.

### 9.6 App behavior

- Without an API address the app runs in demo mode. With one, a database
  failure shows the error state and never falls back to sample data.
- Signed out: only the sign-in card is shown. "Sign out" is in the header.
- No connection: "Record sale" shows an error, keeps the form open and can be
  retried. There is no offline queue and no live update (use Refresh).
- Sales saved earlier in localStorage are test data and are not moved.

### 9.7 Airtable limits

| Plan | Records per base | API calls per month |
| --- | --- | --- |
| Free | 1,000 | 1,000 |
| Team (about $20 per user a month, paid yearly) | 50,000 | 100,000 |
| Business (about $45 per user a month, paid yearly) | 125,000 | no monthly cap |

Checked December 2026. **The Free plan is for trying it out only.** At about
150 sales a day (the sample data's assumption), its record limit is reached in
about a week. Team lasts under a year before old sales must be exported and
moved out. Opening the dashboard costs a few to about 15 calls and recording a
sale about 3 to 5, so Team's monthly calls are enough (estimate).

### 9.8 Turning it on

1. In Airtable, create a personal access token with the scopes and base of 9.5.
2. In Cloudflare, connect the Worker `bakery-dashboard` to this repository
   (root directory left empty; `wrangler.toml` does the rest). Then, under the
   Worker's Settings, Variables and Secrets, add `AIRTABLE_TOKEN` and
   `SESSION_SECRET` (a long random text) with the type Secret. Secrets Store
   entries are not used.
3. Open `password.html` on the site, create a hash for each person and add
   them to `Staff` with `Active` checked.
4. Put the Worker address in `js/config.js`.
5. In `Products`, set the real prices and `Stock in`.

### 9.9 Acceptance criteria

- [ ] A sale recorded on one device appears on another after Refresh.
- [ ] A signed-out visitor can read and write nothing, also by calling the API
      directly.
- [ ] A wrong password or an inactive account cannot sign in.
- [ ] Sending the same sale twice saves it once.
- [ ] Totals for a test day match a hand-checked sum.
- [ ] No token or secret in the repository or its history.

## 10. Currency symbols

A third view, "Currency symbols" (`#currencies`), lists every currency Fixer
knows: name, code and symbol, with search by code or name. It is for reference
only: prices and sales stay in US dollars.

- The page asks the Worker (`GET /api/symbols`, signed in), and the Worker
  calls `https://data.fixer.io/api/symbols`. The page never sees the key.
- The key is the Cloudflare secret `FIXER_API_KEY`, type Secret, added next to
  those of 9.8. It is never put in the repository or the page. Without it only
  this view shows an error.
- The symbol comes from the browser; where it knows none, the code is shown.
- To spare the Fixer request limit, the list is kept for a day in the browser
  and in the Worker's memory.
- In demo mode the view says that it needs the database connection.
