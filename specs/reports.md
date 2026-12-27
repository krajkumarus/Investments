# Reports

Read with `common.md`, `portfolio.md` and `income.md`.

## Purpose

Show income, gains and performance for any year.

## Requirements

- **REP-1** Choose a report, a calendar year (January to December) or an Indian financial year (April to March), and optionally a portfolio or market.
- **REP-2** **Dividend income**: dividends by holding, month and portfolio, split into reinvested and cash, with tax withheld.
- **REP-3** **Realized gains**: every sale in the year, one row per lot sold, with short and long term totals. Cash dividends are a separate line.
- **REP-4** **Performance summary**: start value, end value, money added, money taken out, gain and return.
- **REP-5** Each report states the period, currency, exchange rate and its date.
- **REP-6** Each report says it is for information only and not for filing taxes.
- **REP-7** Every report table has search and sorting.

## Design

### Screen

```text
Reports
[ Dividend income | Realized gains | Performance summary ]
Year type [Calendar | Financial]  Year [2026]  Portfolio [All]  Market [All]

1 January to 31 December 2026. $1 = ₹92.93 on 24 December 2026.

Short term  +$1,204.00    Long term  +$3,310.50    Dividends  $356.20
[table]
For information only. Not for filing taxes.
```

- Financial years are named "2026-27".
- The year list runs from the first transaction to the current year. The current year is labelled "so far".

### Dividend income

- Uses dividends with the status Received, by the date received: the pay date, or the ex-date if there is none.
- Includes both reinvested and cash dividends.
- Can be grouped by holding, month or portfolio, with a column chart by month.
- Shows how many are still estimated.

### Realized gains

| Column | Notes |
|---|---|
| Holding, quantity | |
| Bought, sold | Dates |
| Proceeds, cost | Fees included. A sale's fees are shared across its lots by quantity. |
| Gain, gain % | Against that lot's cost |
| Term | Long if held for more than one year, as defined in `portfolio.md` |

The US rule applies to every holding, including Indian ones.

### Performance summary

| Figure | Calculation |
|---|---|
| Start value | Value at the end of the day before the period starts |
| End value | Value at the end of the period, or now |
| Money added | Cost of buys, leaving out reinvested ones |
| Money taken out | Proceeds of sales after fees, plus cash dividends |
| Gain | End value - start value - money added + money taken out |
| Return | Gain / (start value + each amount added or taken out x the share of the period it was in place for) |

Amounts taken out count as negative in the last row. This is the Modified Dietz method, which stops new money from looking like growth. If the result can't be worked out, it shows a dash.

The table has one row per portfolio and a total. Portfolios are shown as they are today, so a moved holding counts in its current portfolio for the whole year.

### API

`GET /api/reports/{dividends|gains|performance}?year_type=&year=&portfolio=&market=`

## Edge cases

- **Nothing in the period**: "No sales in 2024-25".
- **No price at the start or end**: the report names the holdings left out.
- In the Original view, totals show one line per currency, and performance has one return for each.

## Worked example

Start value $10,000 on 1 January. $2,000 added on 2 July 2026. End value $13,000. No money taken out.

- Gain: 13,000 - 10,000 - 2,000 = $1,000
- 2 July to 31 December is 183 of 365 days, counting both. Return: 1,000 / (10,000 + 2,000 x 183 / 365) = 9.09%

## Done when

- The worked example gives these exact figures.
- Realized gains for all years add up to the realized gain on the Portfolio page.
- A sale on 31 March and one on 1 April fall in different financial years.
- A sale exactly one year after the buy is short term, and one day later is long term.
