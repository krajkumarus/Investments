# Implementation plan: Investment Tracker MVP

Built from `docs/intent.md`, `specs/spec.md` and the section specs. No code exists yet. This plan follows the defaults for concerns 1 to 5 in `specs/spec.md`.

Requirement IDs (such as `PORT-5`) point to the spec, which holds the full rules and is not repeated here.

## Token budget

- **One phase per session.** Start each with `/clear`, then read only this file, `specs/common.md` and the files the phase names. This saves more than compacting does.
- **Compact above 80%.** Check `/context` after each task. Above 80% (320k of 400k), finish the current step, note progress in `docs/STATUS.md`, then run `/compact`. To make this automatic, set `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` to `80` under `env` in `.claude/settings.json`, and confirm with `/context` that it takes effect.
- **Keep reads small.** Don't reread the mockups as a whole (about 88 KB of code). Look at the one screenshot or function a screen needs.
- **Keep output small.** Run one test file while working, and `npm test` once at the end of a phase.
- **No subagents** unless asked. Each one starts cold and reads everything again.
- **Stop at any phase end.** Every phase leaves a working, committed app.

The estimates below are rough guesses of the total tokens a phase uses. Compare them with the real figure after phases 0 and 1, and scale the rest.

| Priority | Phases | Estimate | Result if you stop here |
|---|---|---|---|
| Must | 0 to 3 | 750k | Holdings with correct gains, live prices, goals |
| Should | 4 to 6 | 500k | Dividends, dashboard, drag board |
| Later | 7 to 10 | 420k | Reports, CSV import, news, audit screen, calculators |
| Always | 11 | 100k | Full browser check of whatever was built |

## Files that change

Everything is new except where marked. The layout is the one in `specs/common.md`.

| Path | Holds | Phase |
|---|---|---|
| `package.json`, `pyproject.toml`, `uv.lock`, `.gitignore` | Commands (`dev`, `test`, `seed`), dependencies, ignored data | 0 |
| `scripts/check.mjs`, `scripts/dev.mjs` | Version checks, install, start both, open browser | 0 |
| `backend/app/main.py`, `backend/app/common/` | App, database, exact decimal type, errors, settings, audit service, backup | 0, 1 |
| `backend/migrations/`, `backend/sample/` | Alembic versions, sample data | 1, then grows |
| `backend/app/calc/` | `money.py`, `lots.py`, `currency.py` (1); `goals.py` (3); `dividends.py` (4); `history.py` (5); `reports.py` (7) | 1 to 7 |
| `backend/app/providers/` | `base.py`, `fake.py` (0); `yahoo.py`, `frankfurter.py` (2) | 0, 2 |
| `backend/app/jobs/` | Scheduler and the price, split, rate (2), dividend (4) and news (9) jobs | 2, 4, 9 |
| `backend/app/sections/<name>/` | Routes and services: `portfolio`, `live_data`, `goals`, `income`, `dashboard`, `reports`, `news`, `audit` | One per phase |
| `frontend/src/common/` | Theme, layout, data table, record form, delete dialog, money, status label, chart panel | 0, 1, 3 |
| `frontend/src/sections/<name>/` | One folder per screen | One per phase |
| `backend/tests/`, `frontend/src/**/*.test.ts(x)`, `e2e/` | Tests, listed under Proof | All |
| `docs/STATUS.md` (existing) | Progress and how to run | All |
| `specs/dashboard.md` (existing) | Brought in line with the final mockup | 5 |

`README.md` is left as it is.

## Order of work

Each task is test first: write the test from Proof, see it fail, make it pass, commit. Each phase ends with `npm test` green, a look at 1280 px and 1440 px with no console errors, and an update to `docs/STATUS.md`.

**Before phase 0:** install Node.js 24 or later (this computer has 22.16.0), and check that Google Chrome is installed.

### Phase 0: Skeleton (100k)

Also read: nothing.

1. Commands and checks: `COM-1`, `COM-2`, `COM-8`.
2. Backend: FastAPI, SQLite connection (foreign keys, write-ahead logging), decimal column type, error shape `{message, fields}`.
3. Frontend: navigation, header, routes, theme values and bundled fonts (`COM-20`, `COM-21`, `COM-24`).
4. Test setup: pytest, Vitest, Playwright. `INVEST_DB` picks the database file and `INVEST_PROVIDER=fake` picks the fake source, so tests never touch your data or the internet (`COM-7`).

### Phase 1: Portfolio core (350k, may take two sessions)

Also read: `portfolio.md`, `audit.md`.

1. `calc`: splits, lot cost, sales, holding and group figures, currency conversion. Pure functions, decimals only.
2. Tables, migrations, audit service (`AUD-1` to `AUD-3`, recording only).
3. API for portfolios, holdings, buys, sells and splits, with delete effects and the 409 conflict check.
4. Sample data, `npm run seed`, backups, "Start with my own data" (`COM-4` to `COM-6`). Seed goals, dividends and news when their tables arrive.
5. Shared table, form, delete dialog, money and currency switch (`COM-10` to `COM-15`, `COM-22`, `COM-23`, `COM-25`).
6. Portfolio table and transactions views, holding page, sell form with lot choice (`PORT-1` to `PORT-9`). Goal reductions (`PORT-7`) are finished in phase 3.

Second session, if needed, starts at task 5.

### Phase 2: Live data (150k)

Also read: `live-data.md`.

1. `MarketData` and `ExchangeRates` protocols, fake provider, then `yfinance` and Frankfurter.
2. Price, split and rate jobs: batching, retries, checks, partial failure (`LIVE-1`, `LIVE-3`, `LIVE-4`). Splits complete `PORT-10`.
3. 5 years of price history, lookup on "Add holding".
4. Refresh, status panel, offline note, manual prices and rates (`LIVE-2`, `LIVE-5` to `LIVE-8`).

### Phase 3: Goals (150k)

Also read: `goals.md`.

1. `calc/goals.py`: invested amount, yearly rate, target path, status.
2. API: goals, preview, assign, remove, move; share limits.
3. Goals page with tracks and table, goal page with chart, forms (`GOAL-1` to `GOAL-10`, `GOAL-12`, `GOAL-13`).
4. Goal reductions in the sell flow and the holding delete effects.

### Phase 4: Income (200k)

Also read: `income.md`, `goals.md`.

1. `calc/dividends.py`: split by goal, reinvest or cash, status.
2. Dividend job: one record per holding and ex-date, suggestions before the added date (`INC-5`, `INC-6`, `INC-9`).
3. Edit, confirm and delete, updating the reinvested lot (`INC-7`, `INC-8`).
4. Income screen (`INC-1` to `INC-4`).

### Phase 5: Dashboard (200k)

Also read: `dashboard.md`, and the `dashboard-*.png` mockups.

1. **First, update `specs/dashboard.md`** to match the final mockup (tabs, 1M to All periods, waffle allocation, goal views, dividend calendar), and have it reviewed.
2. Value and cost history, `GET /api/dashboard` and `/value`.
3. Panels `DASH-1` to `DASH-8`. News shows seeded stories until phase 9.

### Phase 6: Board and column order (100k)

Also read: `portfolio.md`.

1. Board with `@dnd-kit`, move route, saved positions, keyboard and "Move to" (`PORT-14` to `PORT-16`).
2. Rearranging table columns (`PORT-3`).

### Phase 7: Reports (120k)

Also read: `reports.md`. Build the three calculations, then the screen (`REP-1` to `REP-7`).

### Phase 8: CSV import (100k)

Also read: `portfolio.md`. Template, preview, duplicates, lot choice, all-or-nothing save (`PORT-11` to `PORT-13`).

If real data matters more to you than reports, build this straight after phase 3.

### Phase 9: News (90k)

Also read: `news.md`. Job, matching, word score, screen (`NEWS-1` to `NEWS-6`).

### Phase 10: Audit screen and calculators (110k)

Also read: `audit.md`, `calculators.md`. `AUD-4` to `AUD-7`, then `CALC-1` to `CALC-6`.

### Phase 11: Full check (100k)

Use the app in a real browser as a portfolio manager would, against success criteria 1 to 7 and 9 in `docs/intent.md`. Criterion 8 needs a month of real use.

## Risks

| Risk | Effect | What we do |
|---|---|---|
| Tokens run out mid-phase | Half-built feature | One phase per session, a commit per task, progress noted in `docs/STATUS.md`. Must phases go first. |
| Compacting loses detail | Rules get guessed | Compact only between steps. The spec and this file hold the rules, so reread the one section needed. |
| Node.js 22.16.0 installed | `npm run dev` refuses to start | Upgrade before phase 0. |
| `python` is not on the path | Backend won't start if called directly | Always run it through `uv`, which can fetch Python itself. |
| `specs/dashboard.md` is behind the final mockup | Dashboard built twice | Update the spec first (phase 5, task 1). |
| Spec text disagrees on the goal rate | Concern 9 and the audit example say you set it; `GOAL-3` says it is calculated | Follow `GOAL-3`. Correct the other two in phase 3. |
| Concerns 1 to 5 are undecided | Rework in data model or income | Decide before phase 1. Concern 2 (broker) and 4 (old dividends) change tables. |
| `yfinance` changes or limits requests | Refresh fails | Provider interface, saved data, manual entry. Only one manual live run per phase 2, 4 and 9. |
| Lot, split and goal math is wrong | Figures don't match the broker | Pure `calc` functions, decimals, the spec's worked examples written first. |
| Back-dated edits, sells and splits interact | Negative lots or goals over-assigned | One shared validation replays the holding's history before every save and delete. |
| Windows, Mac and Linux differ | The one command fails elsewhere | Start scripts in Node with no shell syntax. Only Windows can be tested here, so say so in `docs/STATUS.md`. |
| Restart and offline are hard to test | Gaps in proof | The end-to-end setup can stop and start the backend on the same database, and block the fake provider. |
| 200 holdings, 10 years of prices | Dashboard over 2 seconds | Load prices in one query. A timed test in phase 5. |

## Proof

A phase is done only when its tests pass and `npm test` is green. Test names include the requirement ID. No test uses the internet.

### Unit tests

| Phase | File | Proves |
|---|---|---|
| 0 | `backend/tests/test_decimal_type.py` | Decimals round-trip exactly: 6 places for quantity and price, 8 for rates |
| 1 | `backend/tests/test_calc_lots.py` | Worked example: cost $1,001 and $1,500; sale gain $747.50; unrealized $849.50 (67.93%); realized 29.89%; after a 2 for 1 split, 20 shares at cost $1,250.50 |
| 1 | `backend/tests/test_calc_money.py` | Group percentages from totals; dash on zero divisor; no price; day's gain for same-day buys; long term: 10 Mar 2025 to 10 Mar 2026 is short, to 11 Mar is long |
| 1 | `backend/tests/test_portfolio_rules.py` | Lots chosen equal quantity sold; future date and later-sale conflicts refused; every delete rule; audit saved with the change or not at all |
| 1 | `frontend/src/common/money.test.ts`, `form.test.tsx` | `$12,345.60`, `₹12,34,567.00`; errors beside the field, typed values kept |
| 2 | `backend/tests/test_jobs.py` | One job failing leaves others running and saved data intact; symbol mapping (`.NS`, `.BO`, `BRK-B`); bad prices skipped; second run changes nothing |
| 3 | `backend/tests/test_calc_goals.py` | $10,000 at 14% for 15 years from 5 Jan 2026: $10,698.08, $11,400.00, $12,996.00, target $71,379.38; rate 14% from $6,000 at 10% and $4,000 at 20%; all four statuses |
| 3 | `backend/tests/test_goal_rules.py` | Over-assigning and wrong market refused through the API; delete frees shares |
| 4 | `backend/tests/test_dividends.py` | $16.80 cash and $11.20 buying 0.32 shares; all four reinvest cases; setting change leaves past records; rerun adds nothing; ex-date buy and sell rules; deleted stays ignored |
| 5 | `backend/tests/test_dashboard.py` | Totals equal Portfolio totals in all three views; 200 holdings and 10 years under 2 seconds |
| 6 | `backend/tests/test_move.py` | Move keeps history and saves position |
| 7 | `backend/tests/test_reports.py` | Return 9.09% with gain $1,000; 31 Mar and 1 Apr in different years; all years' realized gains equal the Portfolio figure |
| 8 | `backend/tests/test_import.py` | One bad row saves nothing and names the row; duplicates; 5 MB and 10,000 row limits |
| 9 | `backend/tests/test_news.py` | Other-company story left out, TCS story kept; 0.05 and -0.05 boundaries; only `http` and `https` |
| 10 | `frontend/src/sections/calculators/*.test.ts` | Compound final 58,785.61; loan payment 1,798.65, last 1,800.09, interest 347,515.44; balance 0.00 at 0%, 6%, 14% over 1, 15, 30 years |

### End-to-end tests (`e2e/`, Playwright with Google Chrome)

| Phase | File | Journey |
|---|---|---|
| 0 | `start.spec.ts` | App opens, every navigation link works, no console errors |
| 1 | `portfolio.spec.ts` | Add, search, sort, edit and delete a portfolio and holding; delete asks first; sell with lots chosen |
| 1 | `persistence.spec.ts` | Change survives refresh and restart; currency choice remembered; seed restores samples and leaves a backup; start empty |
| 2 | `offline.spec.ts` | With the source failing, screens work and the header says offline; manual price changes value |
| 3 | `goals.spec.ts` | Add a US goal, see target and status; Indian goal has no target fields; move shares; sell shares held by a goal |
| 4 | `income.spec.ts` | Toggle reinvest, add and correct a dividend, accept a suggestion |
| 5 | `dashboard.spec.ts` | Figures match Portfolio; a new buy shows without reload; all charts present; empty state |
| 6 | `board.spec.ts` | Drag to another column and to a lower place, keyboard move; place survives refresh and restart |
| 7 | `reports.spec.ts` | Three reports, both year types, search and sort, disclaimer |
| 8 | `import.spec.ts` | Download template, preview, confirm |
| 9 | `news.spec.ts` | Search with each filter; story opens in a new tab |
| 10 | `audit.spec.ts`, `calculators.spec.ts` | Entries for each action; automatic ones can't be changed; follow-up note; calculators by keyboard and offline |

### Checked by a person

- Looks and brand (`COM-20` to `COM-25`, success criterion 6): each screen at 1280 px and 1440 px.
- One real refresh against the live sources, listing any holding that failed.
- 20 real headlines compared with their marking, noted in `docs/STATUS.md`.
