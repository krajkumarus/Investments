# Portfolio

Read with `common.md`.

## Purpose

Keep every holding in one place, grouped by portfolio, with accurate cost and gains.

## Requirements

### Portfolios and holdings

- **PORT-1** Add, edit and delete portfolios.
- **PORT-2** Add, edit and delete holdings. Each belongs to one portfolio. Adding a holding also records its first buy: quantity, date of purchase and price paid per share.
- **PORT-3** List holdings grouped by portfolio, with a total for each group and overall. Columns: name and symbol, quantity, price, cost basis, market value, day's gain, day's gain %, unrealized gain, unrealized gain %, realized gain, realized gain %. Columns other than name and symbol can be rearranged, by dragging a heading or with Alt and the left or right arrow. One order applies to every portfolio, is kept after a refresh and a restart, and can be reset.

### Transactions

- **PORT-4** Record a buy: holding, date, quantity, price, fees, broker and note. Each buy is a lot.
- **PORT-5** Record a sell and choose how many shares come from each lot. The chosen shares must equal the quantity sold.
- **PORT-6** While choosing lots, show each lot's date, remaining quantity, cost, and the gain and term (short or long) that would result.
- **PORT-7** If a sale leaves fewer shares than are assigned to goals, choose which goals give up shares.
- **PORT-8** Edit and delete transactions, unless doing so would break a later sale or goal.
- **PORT-9** Filter holdings and transactions by broker.
- **PORT-10** Splits and bonus shares adjust quantity and price per share, leaving total cost unchanged. They can be added, edited and deleted.

### Import

- **PORT-11** Download a CSV template and upload it filled in.
- **PORT-12** Preview every row before saving, with errors, likely duplicates and the lots chosen for each sale. Nothing is saved until confirmed.
- **PORT-13** An import is saved completely or not at all.

### Board

- **PORT-14** A board shows one column per portfolio and one card per holding.
- **PORT-15** Dragging a card to another column moves the holding and updates both totals.
- **PORT-16** A card stays exactly where it was dropped, after a refresh and a restart. The same move can be made with the keyboard, or with "Move to" on the card.

## Design

### Screens

The page has three views: **Table**, **Board** and **Transactions**. The main actions are "Record buy", "Record sell", "Import" and "Add portfolio".

```text
Portfolio            [Record buy] [Record sell] [Import] [Add portfolio]
[ Table | Board | Transactions ]   Search [........]   Broker [All]

US Growth                       Value      Day        Unrealized   Realized
  Apple  AAPL     40  $345.67   $13,826    +$88 0.6%  +$4,210 44%  +$310 2%
  ...
  Total                         $48,300    ...
```

**Holding page**: opens from any holding name. Shows its figures, price chart with buys and sales marked, open lots, transactions, dividends, splits, goals it's assigned to, and news.

**Board card**: name, symbol, value and day's gain %. The column heading shows the portfolio's name, total value and number of holdings.

### Rules

- A holding is unique by symbol and market. An Indian share bought on both NSE and BSE is one holding, with one exchange as its price source.
- Market sets currency: US holdings use USD, Indian holdings use INR. Market can't be changed once there are transactions.
- When adding a holding online, the app looks up the symbol and market as soon as they are entered, and fills in the name, exchange, type and latest price. They can be changed. Offline, or if nothing is found, a message says so and they are typed in.
- The sell form starts with the oldest lots chosen. This is only a starting point.
- The first buy entered with a new holding is an ordinary lot, with no fees, broker or note. It can be edited under Transactions. The date can't be in the future.
- The column order is saved in the database as a setting (`/api/settings`). Moving a column keeps the table sorted by the same column.
- A sale can only use lots bought on or before its date, and never more than a lot has left.
- Long term means the sale date is later than the same day one year after the buy date. 10 March 2025 to 10 March 2026 is short term; to 11 March 2026 is long term.
- Moving a holding takes its full history, including realized gains, to the new portfolio.
- Board order is saved as a position in each column. Table sorting does not change it.
- New prices do not move a card.

### Deleting

| Record | What happens |
|---|---|
| Portfolio | Its holdings move to a portfolio chosen in the dialog. The last portfolio can't be deleted while it has holdings. |
| Holding | Its transactions, dividends, splits, goal assignments, prices and news links are deleted. Audit entries stay. |
| Buy | Refused if any of its shares were sold, or if goals would have more shares assigned than are owned. |
| Sell | Its shares return to their lots, and to the goals that gave them up. |
| Split | Quantities return to what they were. Refused if a later sale would then exceed the shares owned. |

### CSV template

| Column | Needed | Notes |
|---|---|---|
| `date` | Yes | `YYYY-MM-DD` |
| `type` | Yes | `BUY`, `SELL`, `DIVIDEND` (cash) or `REINVEST` |
| `symbol`, `market` | Yes | Market is `US` or `INDIA` |
| `quantity`, `price` | For all but `DIVIDEND` | As traded, before any later split |
| `amount` | For `DIVIDEND` | Total before tax |
| `fees`, `tax`, `broker`, `note` | No | |
| `portfolio` | For new holdings | Created if it doesn't exist |
| `lot_date` | No | For `SELL`. If empty, the preview starts with the oldest lots, and you can change them. |

- Limits: 5 MB and 10,000 rows.
- A row matching an existing one on date, type, symbol, quantity, price and broker is marked "Likely duplicate" and left out unless ticked.
- Currency comes from the market, so there is no currency column.

### API

| Route | Purpose |
|---|---|
| `/api/portfolio/portfolios` | List, add, edit, delete |
| `/api/portfolio/holdings` | List with figures, add, edit, delete |
| `/api/portfolio/holdings/{id}` | Everything for the holding page |
| `POST /api/portfolio/holdings/{id}/move` | Portfolio and position |
| `/api/portfolio/transactions` | List, add, edit, delete. A sell includes its lots and any goal reductions. |
| `/api/portfolio/splits` | List, add, edit, delete |
| `GET /api/portfolio/lookup?symbol=&market=` | Fill in a new holding |
| `GET /api/portfolio/import/template` | CSV template |
| `POST /api/portfolio/import/preview`, `/confirm` | Check, then save |

## Edge cases

- All shares sold: the holding stays, with zero quantity and its realized gain. A "Show sold holdings" filter reveals it.
- Fractional shares are allowed.
- A date in the future is refused.
- A back-dated sell is refused if any later sale would then exceed the shares owned.
- A split producing a fraction keeps the fraction, and a note suggests checking it against the broker.

## Worked example

| Step | Result |
|---|---|
| Buy 10 at $100, fees $1 | Lot A cost $1,001 |
| Buy 10 at $150, no fees | Lot B cost $1,500 |
| Sell 5 from A and 5 from B at $200, fees $2 | Proceeds $1,998, cost $1,250.50, gain $747.50 |
| Latest price $210 | Value $2,100, cost basis $1,250.50, unrealized gain $849.50 (67.93%) |
| Realized gain % | $747.50 / $2,501 = 29.89% |
| 2 for 1 split afterwards, price $105 | 20 shares, cost basis still $1,250.50, value $2,100 |

## Done when

- The worked example gives these exact figures.
- A holding can be moved by dragging and by keyboard, and its place survives a restart.
- A CSV with one bad row saves nothing and points to the row.
- Every delete rule above has been tried in the browser.
