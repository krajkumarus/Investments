# Goals

Read with `common.md` and `portfolio.md`. Income goals are goals with extra dividend rules, described in `income.md`.

## Purpose

Set shares aside for a specific purpose, and see at a glance whether each US goal is on track.

## Requirements

- **GOAL-1** Add, edit and delete goals.
- **GOAL-2** Each goal is a US goal or an Indian goal, chosen when it is created. The market can't be changed while shares are assigned.
- **GOAL-3** A US goal needs an investment amount and currency, yearly rate, target years, biweekly amount and start date. All can be edited later.
- **GOAL-4** An Indian goal has no investment amount, rate, years or target. The form does not show those fields.
- **GOAL-5** Assign all or some of a holding's shares to a goal, and remove them. Only holdings from the goal's market can be chosen. Shares assigned across all goals can never exceed the shares owned.
- **GOAL-6** US and Indian goals are listed separately, with name, value and performance. US goals also show the balance remaining and a status.
- **GOAL-7** A completed goal is highlighted in a different color.
- **GOAL-8** Selecting a US goal shows its target, its value now, its status, and how far ahead or behind it is in money and percent.
- **GOAL-9** A US goal's chart compares its actual value with its target path.
- **GOAL-10** Selecting an Indian goal shows its value and gains over time, with no status.
- **GOAL-11** A US goal shows how much of the planned amount has been invested, and says "Fully invested" when it is reached.

## Design

### Screens

```text
Goals                                                     [Add goal]
US goals
  Mortgage Backup   [====actual====|-------]  $10,310 of $67,246
                                   ^ path today          Behind by $446
  Kids Education    [===============|=====]   ...        On track
  New Car           [=======================]            Complete

Indian goals
  Family Home       ₹8,42,000    Gain +₹1,12,000  15.3%
```

- Each US goal is a track from zero to its target. The filled part is the actual value, and a marker shows where the path is today. The gap between them shows the position before any number is read.
- **On track**: Sea Green fill. **Behind**: Raspberry fill. **Complete**: the whole row has a Marigold background with a check mark. All have a word beside them.
- A "Table" view shows the same goals in the shared table, with search, sorting, edit and delete.

**Goal page**: summary at the top, then the chart, assigned holdings and activity. The chart shows the target path as a dashed line to the end date, and the actual value as a solid line up to today.

### Target path

- A biweekly contribution is planned every 14 days, starting on the start date, until the investment amount is reached. The last one may be smaller.
- For a contribution made `y` years ago at yearly rate `r`:
  - up to one year: `contribution x (1 + r x y)`
  - after one year: `contribution x (1 + r) ^ y`
- `y` is the number of whole years passed, plus the share of the current year passed.
- The path on any date is the sum for all contributions planned by then. The target is the path on the end date, which is the start date plus the target years.
- A one-time investment is a biweekly amount equal to the investment amount.
- The path uses the plan, not actual purchases, so missed contributions show as being behind.

### Actual figures

| Figure | Calculation |
|---|---|
| Shares in the goal | Sum of `goal_share` up to the date, adjusted for splits |
| Value | Shares x price. Cash from dividends and sales is not included. |
| Cost basis | Holding's remaining cost basis x goal's shares / shares owned |
| Unrealized gain | Value - cost basis |
| Realized gain | The goal's share of each sale's gain, by quantity, plus its cash dividends |
| Invested so far | Goal's cost basis, leaving out shares bought by reinvesting |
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

- Assigning shares has a date, today by default. It can be set back as far as the shares were owned, so the chart shows the goal's real history.
- Assigned shares are not tied to particular lots. The holding's average cost is used only to split its cost between goals.
- Standard and income goals can both be US or Indian.
- A US goal's amount may be in USD or INR. It is compared with the value at the latest exchange rate.

### Deleting

Deleting a goal frees its shares, which stay in their portfolios. Its past dividends and reinvested shares are kept, with no goal.

### API

| Route | Purpose |
|---|---|
| `/api/goals` | List with figures and status, add, edit, delete |
| `GET /api/goals/{id}` | Goal page |
| `GET /api/goals/{id}/chart` | Path and actual values |
| `/api/goals/{id}/shares` | List, assign, remove |

## Edge cases

- A rate of 0% is allowed: the target equals the investment amount.
- Limits: rate 0 to 100%, years 1 to 50, and amounts above zero.
- If contributions would continue past the end date, the form explains that the biweekly amount is too small.
- Days with no price use the last earlier price.
- A start date in the future gives a path of zero until then.

## Worked example

$10,000 at 14% for 15 years, $400 biweekly, starting 5 January 2026:

| Date | Contributions made | Path |
|---|---|---|
| 6 July 2026 | $5,600 (14) | $5,795.46 |
| 5 January 2027 | $10,000 (25) | $10,755.62 |
| 5 January 2028 | $10,000 | $12,241.72 |
| 5 January 2041 | $10,000 | $67,246.18, the target |

The same amount invested all at once on the start date gives a target of $71,379.38.

## Done when

- The worked example gives these exact figures.
- Each status can be seen in the sample data or reached by editing.
- An Indian holding can't be assigned to a US goal, or the reverse, in the form or through the API.
- Assigning more shares than are owned is refused with the number available.
