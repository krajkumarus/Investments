# Dashboard

Read with `common.md`, `portfolio.md`, `goals.md` and `income.md`.

## Purpose

Answer one question on opening the app: how are my investments performing?

## Requirements

- **DASH-1** Show total value, day's gain, unrealized gain and realized gain for all holdings.
- **DASH-2** A line chart shows total value over time against the cost of the shares held, for 1 month, 6 months, 1 year or all time.
- **DASH-3** A bar chart shows dividends by month for the last 12 months.
- **DASH-4** A visual shows how value is split between portfolios.
- **DASH-5** Every US goal shows its progress and status. Indian goals show value and gain.
- **DASH-6** Show the holdings with the largest gains and losses that day.
- **DASH-7** Show the latest 3 news stories.
- **DASH-8** Every figure matches the section it comes from, and links to it.

## Design

The memorable part is the first panel: the total value sits on a wide chart where the space between value and cost is filled in. Sea Green shows when the investments are worth more than they cost, and Raspberry when they are worth less. Everything below is quieter.

```text
+--------------------------------------------------------------+
| $184,320.55                              1M  6M  1Y  All     |
| Up $612.40 (0.33%) on the day                                |
|                                         ____/ value          |
|                          _____/#########                     |
|        ____/#####################- - - - -  cost             |
|                                                              |
| Unrealized +$31,204    Realized +$4,870 (sales, dividends)   |
+--------------------------------------+-----------------------+
| Goals                                | Allocation            |
| Mortgage Backup [=====|----] Behind  | [tall segmented bar   |
| Kids Education  [=======|==] On track|  with portfolio names |
| New Car         [==========] Complete|  and shares]          |
+--------------------------------------+-----------------------+
| Dividends by month                   | Moved most today      |
| [columns, 12 months]                 | up 3, down 3          |
+--------------------------------------+-----------------------+
| News: three headlines with positive, neutral or negative     |
+--------------------------------------------------------------+
```

- The first panel is full width and about 380 px high. Its chart reaches the panel's edges.
- A short tagline in Instrument Serif sits under the page title: "Your India and US investments, together."
- On opening, the value line draws once in under a second. With reduced motion, it appears at once.

### Charts

| Chart | Form | Color |
|---|---|---|
| Value over time | Two lines with the gap filled. Hover shows date, value, cost and difference. | Value `#04795B`, cost dashed `#4A6B78`, fill Sea Green or Raspberry at 25% |
| Goals | The same tracks as the Goals page | As in `goals.md` |
| Allocation | One tall segmented bar. Selecting a part opens that portfolio. | The portfolio's own color, with "Other" after five |
| Dividends by month | Stacked columns, reinvested and cash | Sea Green, Marigold |
| Moved most | A list with signed percentages, no chart | Gain and loss text |

### Figures

- **Value on a past day**: shares held that day x that day's price, at the latest exchange rate.
- **Cost on a past day**: the cost basis of the shares held that day. The gap is therefore the unrealized gain.
- Days when a market is closed use its last price.
- "Moved most" only includes holdings whose price is from their market's latest trading day.
- The dashboard uses the same backend calculations as the other sections, with none of its own.

### API

| Route | Purpose |
|---|---|
| `GET /api/dashboard` | Everything except the value chart |
| `GET /api/dashboard/value?range=1y` | Value chart |

## Edge cases

- **No holdings**: one message, "Add your first holding to see how it performs", with "Record buy" and "Import".
- **No goals or dividends**: that panel says what will appear there and links to where to start.
- **More than 6 goals**: those behind come first, then a link to the rest.
- **Holdings without a price**: a note says how many are left out of the total.
- **Original currency view**: figures show one line per currency, and the combined charts use USD.

## Done when

- Total value equals the total on the Portfolio page, in all three currency views.
- Recording a buy, moving a holding or changing a price updates the dashboard without a manual reload.
- With 200 holdings and 10 years of prices, it opens in under 2 seconds.
- It has been checked by eye at 1280 px and 1440 px, with the sample data and with no data.
