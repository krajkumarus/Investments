# Income

Read with `common.md`, `portfolio.md` and `goals.md`. Fetching is in `live-data.md`.

## Purpose

Record every dividend, decide whether it is reinvested or kept as cash, and follow income goals.

## Requirements

- **INC-1** List income goals with their value, dividends in the last 12 months, and reinvest setting. US income goals also show their target and status.
- **INC-2** Turn reinvesting on or off for each income goal. Changing it affects later dividends only.
- **INC-3** List all dividends, for every holding, with search, sorting, add, edit and delete.
- **INC-4** Show upcoming dividends where the data source gives a date.
- **INC-5** Create a dividend record automatically when a new one is found for a holding.
- **INC-6** Apply the rule in the table below to each group of shares.
- **INC-7** Mark figures worked out by the app as "Estimated" until confirmed or corrected.
- **INC-8** Allow the amount, tax withheld, dates, reinvested quantity and price to be edited to match the broker.
- **INC-9** List dividends from before a holding was added as suggestions, to accept as cash, accept as reinvested, or ignore.

### Reinvest or cash

| Shares | US | India |
|---|---|---|
| In an income goal | The goal's setting | The goal's setting |
| In a standard goal, or no goal | Reinvest | Cash |

- **Reinvest** buys more of the same holding as a new lot. If the shares were in a goal, the new shares join that goal.
- **Cash** adds the amount, after tax withheld, to realized gain, on its own "Dividends" line.

## Design

### Screens

```text
Income                                              [Add dividend]
Last 12 months   $1,842.10      Next expected   SCHD, 24 Mar, about $33

Income goals
  Monthly Income     $24,300   $1,120 in 12 months   Reinvest [on]
  Rupee Income       ₹3,10,000 ₹14,200 in 12 months  Reinvest [off]

Dividends by month    [stacked columns: reinvested, kept as cash]

Upcoming    Dividends    Suggestions (12)
```

- "Next expected" only uses dates from the data source. The app does not guess future dates. If there are none, it says "No dates announced".
- An estimated dividend has an "Estimated" label and a "Confirm" action.

### How a dividend is processed

1. The dividend job finds a dividend by its ex-date. One holding and ex-date gives one record, so repeated runs never create a second.
2. The app counts shares owned at the end of the day before the ex-date, and splits them by goal, with one part for shares in no goal.
3. Each part takes the action from the table above, using the setting in force when the record is first created.
4. Until the ex-date the status is **Upcoming**, and quantities follow any buys or sales.
5. From the ex-date it is **Expected** if a later pay date is known. Otherwise it is **Received**.
6. When it becomes Received, cash is added to realized gain, or the new lot is created.

- A reinvested lot is dated on the pay date, or the ex-date if there is no pay date. It uses that day's closing price, or the next available one. Quantity is the amount after tax / price.
- If no price is available, the status is **Needs price** until one is fetched or entered.
- The cost of a reinvested lot is the amount reinvested.
- A dividend on or after the date the holding was added is processed automatically. Earlier ones are suggestions.
- Later updates from the data source never overwrite a record that has been confirmed or edited.

### Editing and deleting

- Editing the amount or price of a reinvested part updates its lot.
- Changing a part between reinvest and cash creates or removes the lot.
- Deleting a dividend removes its cash or reinvested lot. It is remembered as ignored, so the next refresh does not bring it back.
- An edit or delete is refused if shares from the reinvested lot were already sold. The message names the sale.
- Turning an income goal into a standard goal keeps its past dividends unchanged.

### API

| Route | Purpose |
|---|---|
| `GET /api/income/summary` | Totals, income goals, monthly chart |
| `/api/income/dividends` | List, add, edit, delete |
| `POST /api/income/dividends/{id}/confirm` | Remove "Estimated" |
| `GET /api/income/suggestions` | Past dividends |
| `POST /api/income/suggestions/apply` | Accept or ignore several at once |
| `PUT /api/income/goals/{id}/reinvest` | Turn on or off |

## Edge cases

- Shares bought on the ex-date do not earn that dividend.
- Shares sold on or after the ex-date still do.
- A holding with no shares on the day gets no record.
- A dividend imported by CSV matches a fetched one if the holding is the same and it is dated from the ex-date to 60 days after. The imported figures win.
- Tax withheld starts at zero. The app does not work it out.

## Worked example

100 shares of a US ETF: 60 in an income goal with reinvesting off, 40 in no goal. Dividend $0.28 a share, closing price $35.

| Part | Amount | Result |
|---|---|---|
| 60 shares, income goal | $16.80 | Cash, added to realized gain |
| 40 shares, no goal | $11.20 | Buys 0.32 shares at $35, as a new lot |

## Done when

- The worked example gives these exact figures.
- All four cells of the reinvest table have been tested, and changing a setting leaves past dividends alone.
- Running the dividend job twice changes nothing the second time.
- A corrected reinvested lot matches a sample broker statement.
