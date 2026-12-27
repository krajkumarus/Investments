# Live data

Read with `common.md`.

## Purpose

Keep prices, dividends, splits, exchange rates and news up to date, without ever getting in the way of using the app.

## Requirements

- **LIVE-1** Separate jobs fetch prices, dividends and splits, exchange rates, and news. One failing does not stop the others. None uses AI.
- **LIVE-2** With no internet, every screen works on saved data and shows how old it is.
- **LIVE-3** A failed or partial refresh never removes or damages saved data.
- **LIVE-4** Jobs run on a schedule while the app is open. Overdue jobs run when it starts.
- **LIVE-5** "Refresh" in the header runs all jobs now.
- **LIVE-6** Show when each job last succeeded, and which holdings could not be updated.
- **LIVE-7** Prices and exchange rates can be entered by hand.
- **LIVE-8** The data source can be replaced by adding one provider file, with no change to other sections.

## Design

### Jobs

| Job | Source | When |
|---|---|---|
| Prices | `yfinance` | At start if over 15 minutes old, then hourly |
| Dividends and splits | `yfinance` | Daily |
| Exchange rate | Frankfurter | Daily |
| News | `yfinance` | Daily |
| Price history | `yfinance` | When a holding is added, an earlier transaction is entered, or a split is found |

- Price history goes back 5 years, or to the earliest transaction if that is older. US goals use it to work out their yearly rate (see `goals.md`).
- Prices are fetched in batches of up to 50 symbols, with a 2 second pause between batches.
- Dividends and news are fetched one holding at a time, with a 1 second pause. For 200 holdings, that is a few minutes in the background.
- A failed request is tried 3 times, waiting longer each time. If the source says there are too many requests, the job stops and waits an hour.
- Only one run of each job happens at a time.
- "Refresh" can be used once a minute.

These limits are starting points, since the source publishes none.

### Provider

```python
class MarketData(Protocol):
    def quotes(self, symbols) -> list[Quote]: ...
    def history(self, symbol, start) -> list[DailyPrice]: ...
    def dividends(self, symbol, start) -> list[DividendEvent]: ...
    def splits(self, symbol, start) -> list[SplitEvent]: ...
    def news(self, symbol) -> list[Story]: ...
    def lookup(self, symbol, market) -> SecurityInfo | None: ...

class ExchangeRates(Protocol):
    def rates(self, start, end) -> list[DailyRate]: ...
```

Providers only fetch and convert to these shapes. The jobs check and save the results. Tests use a fake provider.

### Symbols

| Market | App | `yfinance` |
|---|---|---|
| NSE | `RELIANCE` | `RELIANCE.NS` |
| BSE | `TCS` | `TCS.BO` |
| US | `BRK.B` | `BRK-B` |

### Checking and saving

- Prices must be above zero and in the holding's currency. Anything else is skipped and reported.
- Daily prices are saved adjusted for splits but not for dividends (`auto_adjust=False`).
- When a new split is found, the split is added and the holding's price history is fetched again, in one step. If the fetch fails, neither is saved.
- A move of more than 50% in a day with no split is saved and shown as "Check price".
- A price entered by hand is used for its date until it is deleted. A newer fetched price becomes the latest.
- For a date with no exchange rate, the last earlier one is used. A transaction saved offline gets its rate at the next refresh.

### Screens

The header shows "Updated" with the time of the oldest successful job. Selecting it opens a panel:

```text
Data updates
  Prices           10:42 today       186 of 188 updated   [See 2]
  Dividends        08:00 today       Up to date
  Exchange rate    $1 = ₹92.93       24 Dec               [Edit]
  News             Failed 08:05      Using saved stories  [Try again]
```

Offline, the header says "Offline, using data from 24 Dec".

### Audit

Runs are kept in `job_run` for 90 days. The audit log only gets entries for new dividends, splits, and job failures, so it isn't filled with routine updates.

### API

| Route | Purpose |
|---|---|
| `GET /api/live-data/status` | Each job's state |
| `POST /api/live-data/refresh` | Run all jobs, or one |
| `/api/live-data/prices` | Add, edit or delete a manual price |
| `/api/live-data/rates` | Add, edit or delete a manual rate |

## Edge cases

- A symbol the source doesn't know is saved, marked "No live data", and uses manual prices.
- Closing the app during a job loses only the batch in progress.
- After weeks closed, the next start fills in the missing days.

## Done when

- With the network off, every screen opens and the header says so.
- With a fake provider failing one job at a time, the other jobs still finish.
- One real run against the live sources succeeds for every sample holding, or lists those that didn't.
- Swapping in the fake provider needs no change outside `providers`.
