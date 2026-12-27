# Investment Tracker MVP: specification

Requirements and design for the MVP described in `docs/intent.md`. This file is the index. The detail is in one file per section, plus `common.md`, which every section relies on.

Status: draft for review, 27 December 2026.

## Concerns

Each concern has a default, which the spec already follows. Tell me which to change.

### Please decide

| # | Concern | Default in this spec |
|---|---|---|
| 1 | **Starting with your own data.** The intent only describes resetting to sample data. There is no way to clear the samples and start for real. | Add a "Start with my own data" action, which empties the app. It and the reset command both save a backup copy first. |
| 2 | **Matching brokers.** Success means matching broker statements, but nothing records which broker a trade was made with. | Add an optional broker name to each transaction, and a filter by broker. |
| 3 | **Stock splits and bonus shares.** The intent doesn't mention them. Without them, share counts and gains will be wrong after a split. | Add a split record. Splits are fetched with dividends, applied automatically, and can be corrected by hand. |
| 4 | **Past dividends counted twice.** If you import old trades, fetching old dividends and reinvesting them could duplicate purchases already in your broker statement. | Automatic handling starts from the day a holding is added. Older dividends are listed as suggestions for you to accept or ignore. |
| 5 | **Cash and goal progress.** The app can't know whether cash from dividends or sales is still set aside for a goal. | A goal's value counts only the shares assigned to it. Cash is shown beside it and does not count towards the target. |

### Good to know

| # | Concern | How the spec handles it |
|---|---|---|
| 6 | **Today's exchange rate for everything.** Past gains shown in the other currency will change from day to day, so the same report can give a different figure later. | Reports state the rate and its date. The original currency view does not have this problem. |
| 7 | **Totals in the original currency view.** Dollars and rupees can't be added together. | Tables show one total for each currency. Charts that combine both markets use USD and say so. |
| 8 | **Tables that can't be edited.** The intent wants add, edit and delete on every table. Some tables only show calculated results, such as reports and the loan schedule. | Those tables have search and sorting only. News is a list of stories, not a table. |
| 9 | **14% a year is a demanding rate.** Goals using it may often show as behind, even in reasonable years. | The rate is yours to set for each goal. |
| 10 | **Unofficial market data.** `yfinance` can stop working without notice, is meant for personal use, and does not give upcoming dates for many ETFs. | Saved data, manual entry, and a data source that can be swapped. Review it before going live. |
| 11 | **News accuracy.** The word scoring is a rough guide and was not made for finance. Some stories supplied for a stock are about other companies. | Stories that never mention the holding are left out. |
| 12 | **Brand colors in small text and charts.** White on Cerulean (3.96:1) and on Raspberry (3.62:1) is below the 4.5:1 accessibility minimum for small text. Marigold and Coral are hard to tell apart side by side. | Small labels use darker shades of the same colors. Chart parts always have gaps and text labels. |
| 13 | **Brand skill.** The installed `brand-guidelines` skill contains Anthropic's brand, not yours. | The spec follows `docs/BRAND.md` instead. |
| 14 | **First start needs more than one command.** Node.js, uv and Google Chrome (for tests) must be installed, and the first start needs internet to download libraries. This computer has Node.js 22.16.0, and 24 or later is required. | `npm run dev` checks for what's missing, says how to install it, and installs the libraries itself. |

## Files

| File | Covers | Also read |
|---|---|---|
| [common.md](common.md) | Architecture, data model, money rules, brand, shared parts, API rules | |
| [portfolio.md](portfolio.md) | Portfolios, holdings, buys, sells, splits, CSV import, drag board | |
| [goals.md](goals.md) | US and Indian goals, target path, progress | portfolio |
| [income.md](income.md) | Dividends, income goals, reinvesting | portfolio, goals |
| [live-data.md](live-data.md) | Background jobs for prices, dividends, splits, exchange rates and news | |
| [dashboard.md](dashboard.md) | Landing page | portfolio, goals, income |
| [news.md](news.md) | Stories and positive or negative marking | live-data |
| [reports.md](reports.md) | Dividend income, realized gains, performance summary | portfolio, income |
| [audit.md](audit.md) | Activity log and follow-ups | |
| [calculators.md](calculators.md) | Compound interest, loan schedule | |

## How to use these files

To build or change a section, read `common.md`, that section's file, and anything in its "Also read" column.

- A rule lives in one file only. Other files link to it.
- If two or more sections need something, it goes in `common.md`.
- Every requirement has an ID, such as `GOAL-3`. Tests name the ID they cover. IDs are never reused.

### Adding a new feature

1. Create `specs/<feature>.md` with these headings: Purpose, Requirements, Design (screens, data, API), Edge cases, Done when.
2. Give its requirements a new ID prefix.
3. Add it to the table above, listing the other sections it needs.
4. Add only its own tables, API routes and screens. Change `common.md` only for something another section will share.

## Build order

Each step ends with a working app.

1. **Common and Portfolio**: app shell, database, sample data, audit recording, holdings and transactions
2. **Live data**: prices, exchange rates, splits
3. **Goals**
4. **Income**: dividends, using goals and live data
5. **Dashboard**
6. **Reports**
7. **News**
8. **Audit screen and Calculators**
9. **Full check** in a real browser, against every success criterion

## Success criteria coverage

| Criterion in `docs/intent.md` | Covered by |
|---|---|
| 1. One command, sample data on every screen | COM-1 to COM-6 |
| 2. Add, search, sort, edit, delete, keep, reset | COM-3 to COM-5, COM-10 to COM-14, PORT-1 to PORT-3, GOAL-1 |
| 3. Goals clear at a glance | GOAL-6 to GOAL-10, DASH-5 |
| 4. Drag board | PORT-14 to PORT-16 |
| 5. Dashboard figures match | DASH-1, DASH-8 |
| 6. Sharp, on brand | COM-20 to COM-25, DASH-2 to DASH-5 |
| 7. Works offline, refreshes online | LIVE-1 to LIVE-8 |
| 8. Real use for a month | PORT-4 to PORT-13, INC-1 to INC-9 |
| 9. Checked end to end in a browser | "Done when" in every file |
