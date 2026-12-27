# Goals

Read with `common.md` and `portfolio.md`. Income goals are goals with extra dividend rules, described in `income.md`.

## Purpose

Set shares aside for a specific purpose, and see at a glance whether each US goal is on track.

## Requirements

- **GOAL-1** Add, edit and delete goals.
- **GOAL-2** Each goal is a US goal or an Indian goal, chosen when it is created. The market can't be changed while shares are assigned.
- **GOAL-3** A US goal needs target years and a start date. Both can be edited later. The invested amount and the yearly rate are worked out from the assigned shares and are never typed in.
- **GOAL-4** An Indian goal has no rate, years or target. The form does not show those fields.
- **GOAL-5** Shares are chosen one holding at a time: pick a stock or ETF from a dropdown that shows the unassigned quantity, then enter how many. "Add goal" takes the first holding; "Assign shares" on the goal page adds more. Editing a goal doesn't change its shares. Only holdings from the goal's market with unassigned shares are listed. Shares assigned across all goals can never exceed the shares owned.
- **GOAL-13** Each holding in a goal can be moved to another goal of the same market, or removed. Both take all or some of the shares.
- **GOAL-6** US and Indian goals are listed separately, with name, value and performance. US goals also show the balance remaining and a status.
- **GOAL-7** A completed goal is highlighted in a different color.
- **GOAL-8** Selecting a US goal shows its target, its value now, its status, and how far ahead or behind it is in money and percent.
- **GOAL-9** A US goal's chart compares its actual value with its target path.
- **GOAL-10** Selecting an Indian goal shows its value and gains over time, with no status.
- **GOAL-11** Removed. It tracked how much of a planned amount had been invested.
- **GOAL-12** While shares are being chosen, the form shows the invested amount and value today, and for a US goal the yearly rate, target and its date.

## Design

### Screens

```text
Goals                                                     [Add goal]
US goals
  Mortgage Backup   [====actual====|-------]  $10,310 of $61,354
                                   ^ path today          Behind by $2,370
  Kids Education    [===============|=====]   ...        On track
  New Car           [=======================]            Complete

Indian goals
  Family Home       ₹8,42,000    Gain +₹1,12,000  15.3%
```

- Each US goal is a track from zero to its target. The filled part is the actual value, and a marker shows where the path is today. The gap between them shows the position before any number is read.
- **On track**: Sea Green fill. **Behind**: Raspberry fill. **Complete**: the whole row has a Marigold background with a check mark. All have a word beside them.
- A "Table" view shows the same goals in the shared table, with search, sorting, edit and delete.

**Goal forms**: side panels. "Add goal" is shown below. "Edit goal" has the same fields without the shares and figures. "Assign shares", on the goal page, has only the dropdown, quantity and figures. The dropdown groups stocks and ETFs. "Move" and "Remove" are on each row of the goal's holdings; "Move" asks for the other goal and the quantity.

```text
Add goal
  Name            [..................]
  Market          [US]        Type        [Standard]
  Target years    [15]
  Start date      [27 Dec 2026]

  Stock or ETF    [AMZN, Amazon (35 available)  v]
  Shares          [10]

  Invested amount           $2,131.43
  Value today               $2,285.71
  Yearly rate, from stocks        14%
  Target by 27 Dec 2041    $15,214.00
                                        [Save goal] [Cancel]
```

**Goal page**: summary at the top, then the chart, assigned holdings and activity. The chart shows the target path as a dashed line to the end date, and the actual value as a solid line up to today.

### Invested amount

- The invested amount is the cost basis of the goal's shares, leaving out shares bought by reinvesting. Reinvested dividends therefore count as progress and don't raise the target.
- It changes when shares are added, removed or sold, and the target and path change with it.

### Yearly rate

- Each stock's past return is its average yearly price growth over the last 5 years: `(price today / price then) ^ (1 / years) - 1`, using split-adjusted prices and leaving out dividends.
- With less than 5 years of prices, all of them are used. With less than 1 year, the stock is left out of the rate and shown as "No history".
- The goal's rate is the average of those returns, weighted by each stock's value in the goal, rounded to one decimal. A result below zero counts as 0%.
- It is worked out again when the shares or prices change, so the target and status can move.
- This needs 5 years of prices for each holding, even if it was bought more recently.

Example: $6,000 of a stock that returned 10% a year and $4,000 of one that returned 20% give a rate of 14%.

### Target path

- The path treats the invested amount as invested on the start date.
- On a date `y` years after the start date, at yearly rate `r`:
  - up to one year: `invested amount x (1 + r x y)`
  - after one year: `invested amount x (1 + r) ^ y`
- `y` is the number of whole years passed, plus the share of the current year passed.
- Before the start date the path is zero.
- The target is the path on the end date, which is the start date plus the target years.

A goal is therefore on track when its value has grown from the invested amount at least as fast as its stocks' past rate since the start date. Adding shares raises both the value and the target. High past returns give high targets, and they don't promise future returns.

### Actual figures

| Figure | Calculation |
|---|---|
| Shares in the goal | Sum of `goal_share` up to the date, adjusted for splits |
| Value | Shares x price. Cash from dividends and sales is not included. |
| Cost basis | Holding's remaining cost basis x goal's shares / shares owned |
| Unrealized gain | Value - cost basis |
| Realized gain | The goal's share of each sale's gain, by quantity, plus its cash dividends |
| Invested amount | Cost basis, leaving out shares bought by reinvesting |
| Balance remaining | Target - value, never below zero |

The cost of reinvested shares is their proportional part of the cost basis.

### Status

| Status | When |
|---|---|
| Not started | No shares assigned |
| Complete | Value is at or above the target |
| On track | Value is at or above today's path |
| Behind | Value is below today's path |

If the end date has passed without reaching the target, the status is Behind, measured against the target. If the value later falls below the target, the goal stops being Complete.

### Rules

- Shares chosen when a goal is created count from its start date, or from the date they were bought if that is later. Later changes count from the day they are saved. This gives the chart its history without asking for a date.
- Assigned shares are not tied to particular lots. The holding's average cost is used only to split its cost between goals.
- Standard and income goals can both be US or Indian.

### Deleting

Deleting a goal frees its shares, which stay in their portfolios. Its past dividends and reinvested shares are kept, with no goal.

### API

| Route | Purpose |
|---|---|
| `/api/goals` | List with figures and status, add, edit, delete. Adding includes the shares; editing does not. |
| `POST /api/goals/preview` | Invested amount, value and target for the shares chosen, without saving |
| `GET /api/goals/{id}` | Goal page |
| `GET /api/goals/{id}/chart` | Path and actual values |
| `/api/goals/{id}/shares` | List, assign, remove |
| `POST /api/goals/{id}/shares/move` | Move shares of a holding to another goal, in one step |

## Edge cases

- At a rate of 0%, including when no stock has a year of history, the target equals the invested amount.
- Limits: years 1 to 50.
- A start date in the future is refused.
- A goal left with no shares after a removal, sale or delete is "Not started" and shows no target.
- Days with no price use the last earlier price.

## Worked example

Shares that cost $10,000, with a calculated rate of 14%, for 15 years, starting 5 January 2026:

| Date | Path |
|---|---|
| 6 July 2026 | $10,698.08 |
| 5 January 2027 | $11,400.00 |
| 5 January 2028 | $12,996.00 |
| 5 January 2041 | $71,379.38, the target |

## Done when

- The worked example gives these exact figures.
- The invested amount matches the cost basis of the chosen shares, with reinvested ones left out.
- Each status can be seen in the sample data or reached by editing.
- An Indian holding can't be assigned to a US goal, or the reverse, in the form or through the API.
- Assigning more shares than are owned is refused with the number available.
