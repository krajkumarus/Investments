# Common

Everything shared by two or more sections. Read this with any section file.

## Requirements

### Running and data

- **COM-1** `npm run dev` starts the backend and frontend and opens the app in the browser, on Mac, Linux and Windows.
- **COM-2** Before starting, it checks for Node.js 24 or later and uv. If one is missing, it says which and how to install it. It installs missing libraries itself.
- **COM-3** Every change is saved in the database at once and is there after a refresh and a restart.
- **COM-4** `npm run seed` resets the data to the sample data, after saving a backup.
- **COM-5** "Start with my own data" removes all sample data, after asking and saving a backup. It is offered in a notice shown while sample data is in use.
- **COM-6** Every screen has sample data on first start, with no internet.
- **COM-7** `npm test` runs all tests on a separate database.
- **COM-8** The app only accepts connections from this computer.

### Tables, forms and deleting

- **COM-10** Every table has a search box and columns sorted by clicking the heading.
- **COM-11** Tables of records have an add button, and edit and delete on each row. Tables of calculated results have search and sorting only.
- **COM-12** Deleting asks first. The question names the record and says what will happen to each kind of linked record, with counts.
- **COM-13** If a delete would break other records, it is refused with the reason and what to do first.
- **COM-14** Forms show errors beside the field, keep what was typed, and say how to fix the problem.

### Currency view

- **COM-15** A switch in the header offers USD, INR and Original. The choice applies to every screen and is remembered.

### Look

- **COM-20** All screens follow `docs/BRAND.md`.
- **COM-21** Light mode only. Designed for 1280 px and wider, and usable at 1024 px.
- **COM-22** Every action works with a keyboard, with visible focus. Text contrast is at least 4.5:1.
- **COM-23** Color is never the only signal. Gains and losses also have a sign, and statuses have an icon and a word.
- **COM-24** Fonts are included with the app, so it looks right offline.
- **COM-25** Every screen has a designed state for loading, empty and error.

## Architecture

```text
Browser (React, Vite)
   |  JSON over /api
FastAPI backend
   |- routes    one file per section
   |- services  saving, checks, audit entries
   |- calc      calculations only, no database or network
   |- jobs      scheduled refreshes
   |- providers market data sources, replaceable
   |
SQLite file (SQLAlchemy Core)
```

All investment figures are calculated in the backend, in `calc`, so every screen shows the same number. The two calculators run in the browser because they use no saved data.

```text
package.json  pyproject.toml  uv.lock
scripts/            start and check scripts
frontend/src/
  common/           table, forms, dialogs, money, charts, theme
  sections/<name>/  one folder per section
backend/app/
  common/  calc/  jobs/  providers/
  sections/<name>/  one folder per section
backend/migrations/
backend/sample/     bundled sample data
backend/data/       database and backups, not in version control
e2e/
```

### Libraries

Use the current stable release of each when building.

| Need | Library |
|---|---|
| Tables | TanStack Table |
| Loading and saving data | TanStack Query |
| Pages | React Router |
| Forms and checks | React Hook Form, Zod |
| Dialogs, menus | Radix UI |
| Charts | Recharts |
| Drag and drop | `@dnd-kit/core` and `@dnd-kit/sortable`. The newer `@dnd-kit/react` is still before version 1.0. |
| Fonts | Fontsource packages |
| Styling | CSS modules with the color and spacing values below |
| Database changes between versions | Alembic |
| Scheduled jobs | APScheduler 3 |

## Data model

Every table has an `id`, `created_at` and `updated_at`. Sections own the tables named in their files; this is the whole picture.

| Table | Main fields | Owner |
|---|---|---|
| `currency` | code, name, symbol | common |
| `fx_rate` | date, USD to INR rate, source | live data |
| `setting` | key, value | common |
| `portfolio` | name, description, position, color slot | portfolio |
| `holding` | symbol, name, short name, market (US, India), exchange, type (stock, ETF), currency, portfolio, position | portfolio |
| `transaction` | holding, type (buy, sell), date, quantity, price, fees, broker, exchange rate on the date, source (form, CSV, reinvested), note | portfolio |
| `lot_sale` | sell, buy, quantity | portfolio |
| `split` | holding, date, new shares, old shares, source | portfolio |
| `goal` | name, market, type (standard, income), reinvest, start date, investment amount, currency, yearly rate, target years, biweekly amount | goals |
| `goal_share` | goal, holding, date, quantity (plus or minus), reason (assigned, removed, sold, reinvested), transaction | goals |
| `dividend` | holding, ex-date, pay date, amount per share, status (including suggested and ignored), estimated, source | income |
| `dividend_part` | dividend, goal or none, quantity, gross amount, tax withheld, action (reinvest, cash), reinvested buy | income |
| `price_daily` | holding, date, close, source | live data |
| `quote` | holding, price, previous close, time | live data |
| `job_run` | job, start, end, result, counts, message | live data |
| `news`, `news_holding` | story details; which holdings it mentions | news |
| `audit` | when, type, holding, description, automatic, follow-up date, done, linked entry | audit |

### Storage rules

- Money, prices, quantities and rates are exact decimals in Python, never floats. A custom SQLAlchemy type stores them as text in SQLite, and can store them as numeric in Supabase later. Sums are done in Python.
- Quantities keep up to 6 decimal places, prices up to 6, and exchange rates up to 8.
- Trade, dividend and goal dates are plain dates. Event times are saved in UTC and shown in local time.
- Foreign keys are enforced, and the database uses write-ahead logging so jobs and screens don't block each other. These connection settings are the only database commands not written with SQLAlchemy Core.
- A change that touches several tables is saved completely or not at all, including its audit entry.

## Money rules

### Quantities and splits

A transaction keeps the quantity and price actually traded. For calculations, its quantity is multiplied, and its price divided, by every split dated after it. The same applies to `goal_share`. Saved daily prices are already split-adjusted, so they multiply directly by adjusted quantities.

### Figures for a holding

| Figure | Calculation |
|---|---|
| Lot cost | quantity x price + fees |
| Remaining cost basis | for each lot, lot cost x remaining quantity / bought quantity |
| Market value | remaining quantity x latest price |
| Unrealized gain | market value - remaining cost basis |
| Unrealized gain % | unrealized gain / remaining cost basis |
| Gain on a sale | proceeds - fees - cost of the chosen lots |
| Realized gain | gains on sales + dividends kept as cash, after tax withheld |
| Realized gain % | realized gain / cost of all shares ever bought, sold or not |
| Day's gain | shares held at the previous close x (latest price - previous close). Shares bought on the latest trading day use their buy price instead. |
| Day's gain % | day's gain / (market value - day's gain) |

- Realized gain always breaks down into "Sales" and "Dividends".
- Group totals add the money figures and recalculate percentages from those totals. Percentages are never averaged.
- When the divisor is zero, show a dash.
- With no price available, value and unrealized gain show "No price" and the total says how many holdings are left out.
- The US and India trade on different days, so day's gain shows the date it refers to for each market.

### Currency conversion

- One rate, the latest saved USD to INR rate, converts every figure, including cost and past values.
- The rate and its date appear in the header.
- In the Original view, each row uses its own currency and totals show one line per currency. Charts combining both markets use USD and are labelled "Shown in USD".
- Round only for display: 2 decimals for money, 2 for percentages, up to 6 for quantities.
- Money always shows its currency: `$12,345.60` and `₹12,34,567.00`, with Indian digit grouping for rupees.

## Screen layout

```text
+-----------+-------------------------------------------------+
| Name      | Page title     USD | INR | Original    Refresh  |
|           | $1 = ₹92.93, 24 Dec         Updated 10:42       |
| Dashboard |-------------------------------------------------|
| Portfolio |                                                 |
| Goals     |  Page content, left aligned, 12 columns         |
| Income    |                                                 |
| News      |                                                 |
| Reports   |                                                 |
| Audit     |                                                 |
| Calculators                                                 |
+-----------+-------------------------------------------------+
```

The navigation is Midnight with Sea Mist text. The current page has a Sea Green background with Midnight text.

## Brand in use

### Colors

| Use | Value |
|---|---|
| Page, panel | `#F0F4F5`, white |
| Main text | Midnight `#073B4C` |
| Quiet text | `#4A6B78` |
| Main button | Sea Green `#06D6A0`, Midnight text |
| Selected, filter on | Marigold `#FFC145`, Midnight text |
| Information label | `#0D6E8F`, white text |
| Delete button, alert label | `#C01F48`, white text |
| Gain text | `#04795B` |
| Loss text | `#C01F48` |
| Marigold and Coral as text | `#8A5A00`, `#A8431F` |

`#0D6E8F` and `#C01F48` are darker shades of Cerulean and Raspberry, for small text. The original Cerulean and Raspberry are used for chart fills and large shapes.

### Charts

- Color order: Sea Green, Marigold, Coral, Cerulean, Raspberry. A sixth and later part joins "Other" in `#9DB1B9`.
- A portfolio keeps its color everywhere, whatever the sorting or filter.
- Parts that touch have a 2 px white gap and a text label or legend.
- The first three colors are pale against white, so lines use `#04795B`, and pale fills always have a label.
- One vertical scale per chart. Every chart has hover details and a "Show as table" option.
- Raspberry means "behind" or "loss" when it shows a status. A chart that shows statuses does not also use it for a category.

### Type

| Role | Font | Size |
|---|---|---|
| Lead figure on a page | JetBrains Mono, medium | 48 px |
| Page title | Instrument Sans, semibold | 28 px |
| Panel title | Instrument Sans, semibold | 18 px |
| Body and tables | Instrument Sans | 15 px |
| Figures in tables | JetBrains Mono, right aligned | 14 px |
| Tagline on the dashboard only | Instrument Serif | 22 px |

### Panels

- Rounded 16 px, no outline and no shadow. Controls are rounded 8 px.
- No borders on one edge, no single line at the top of a page, and no gradients.
- Table rows are separated by spacing and a light hover fill.
- Spacing uses steps of 4, 8, 12, 16, 24, 32 and 48 px.
- Motion is only used to show the result of an action, and is off when the computer asks for reduced motion.

### Wording

Sentence case, plain business English, no exclamation marks. Buttons say what they do, such as "Save buy", and the confirmation matches: "Buy saved".

## Shared parts

| Part | Behavior |
|---|---|
| Data table | Search, sort, totals, add, row edit and delete, fixed heading, empty state. Shows 50 rows at a time. |
| Record form | Opens in a side panel. Asks before closing with unsaved changes. |
| Delete dialog | Loads the effects from the backend, then asks. The safe choice has focus. |
| Money and percentage | Formats, applies the currency view, and adds sign and color. |
| Status label | Icon, word and color. |
| Chart panel | Title, chart, legend, hover details and table view. |
| Freshness note | "As of" date for saved prices. Turns to an alert when prices are more than 3 days old. |
| Message | Confirms a saved change. Errors stay until closed. |

## API rules

- Routes start with `/api/<section>`.
- Decimals are sent as text, such as `"1234.50"`. Dates are `YYYY-MM-DD`.
- Figures are returned as `{ "original": ..., "usd": ..., "inr": ... }`, so switching currency needs no new request. A total covering both markets returns `original` as one amount per currency.
- `GET /api/<section>/<record>/{id}/delete-effects` returns what a delete would do and whether it is allowed.
- Errors return `{ "message": ..., "fields": { "quantity": "..." } }`, with status 422 for bad input, 409 for a conflict and 404 for a missing record.
- If a record changed after the form opened, saving returns 409 and the form offers to reload.

| Route | Purpose |
|---|---|
| `GET, PUT /api/settings` | Currency view, sample data notice |
| `POST /api/data/start-empty` | Start with my own data |

## Sample data

- 5 portfolios: US Growth, India Core, Dividend Income, Index Funds, Speculative.
- About 24 holdings: US stocks, Indian stocks, ETFs in both markets, and dividend ETFs.
- About 3 years of buys, some sales, one split, and dividends of both kinds.
- 5 goals: one complete, one on track, one behind, one US income goal and one Indian goal.
- Daily prices, exchange rates, news and audit entries. Sample stories are invented and labelled "Sample".
- Dates are fixed, and screens show their "as of" date. When online, live data continues from there.

Backups are saved as `backend/data/backups/investments-<date>-<time>.db`. The newest 10 are kept.

## Testing

- **Unit, backend**: every calculation, with worked examples, and every save and delete rule.
- **Unit, frontend**: money formatting, forms and calculators.
- **End to end**: each requirement a person can see, including refresh, restart and offline.
- Tests use a fake market data source and never use the internet.
- Each section is also checked by eye at 1280 px and 1440 px, with no browser console errors.

## Done when

- A person can start the app with `npm run dev` and see the dashboard with sample data while offline.
- A change survives a refresh and a restart. `npm run seed` restores the samples and leaves a backup.
- The currency switch changes every figure on every screen.
