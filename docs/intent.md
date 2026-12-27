# Intent: the Investment Tracker MVP

## Problem

My personal investments are spread across several brokerages in India and the USA. I need one place to hold both sets of data and evaluate their performance together.

## Proposed outcome

- Track the performance of stocks and ETFs, set goals, update portfolios and holdings, and track dividends.
- A **portfolio** is a set of stocks held for a broad purpose.
- A **goal** is a set of stocks set aside for one specific purpose, such as Mortgage Backup or Kids Education.
- An **income goal** is a goal for dividend stocks and ETFs. It tracks dividends and can reinvest them.
- See everything in a USD view, an INR view, or each holding's original currency.
- See news for the stocks I hold.
- Run reports for any calendar year or financial year.

This MVP is the foundation for a next phase about intraday calls based on ticker data. Requirements for that come later.

## Users

- **MVP**: one user, on their own computer, every day. No sign-in.
- **Later**: me and my family, a few trusted people who may each have their own portfolios. Sign-in comes then. It is not planned as a public product.
- **Size**: 50 to 200 different stocks and ETFs across all brokers.

## Rules

### Holdings, portfolios and goals

- Each holding belongs to one portfolio.
- Some or all of a holding's shares can be assigned to one or more goals. The total assigned can never be more than the shares owned.
- Shares assigned to a goal are still counted once in overall totals.

### Buying, selling and cost basis

- Every buy is kept as its own lot, with its date, quantity, price and currency.
- When selling, I choose which lots the shares come from. Cost basis and realized gain follow from that choice.
- Transactions are entered in forms, or uploaded in one standard CSV template that I fill in from broker statements. Importing each broker's own file format is not in the MVP.

### Currency

- USD and INR only.
- The USD and INR views convert everything, including cost, at the latest saved exchange rate. Gain percentages for a single holding therefore match its original currency, and currency gains are not shown.
- The exchange rate on each transaction's date is also saved, though not shown, so this method can change later without re-entering data.

### Goal targets

Goals are kept separate by market. Each goal is either a US goal or an Indian goal, chosen when it is created, and only holdings from that market can be assigned to it.

- **US goals** have a target. I enter the investment amount and its currency, the yearly interest rate, the target years and the biweekly contribution when I create the goal. All can be edited later.
- **Indian goals** have no investment amount or target. They have a name and the shares assigned to them, and the app tracks their value, gains and dividends.

For US goals:

- I invest biweekly until the investment amount is reached, then stop and move on to the next goal.
- The target is what the planned contributions grow to at the interest rate by the end of the target years. Example: Mortgage Backup, 15 years at 14% a year.
- Growth on each contribution uses simple interest during its first year and yearly compound interest after that.
- The goal's chart compares its actual value with this target path, and says whether it is on track and how far ahead or behind.

### Dividends

- Income goals have a reinvest setting. The setting in force when a dividend is declared decides what happens to it:
  - **On**: the dividend buys more shares of the same holding, as a new lot.
  - **Off**: the dividend is kept as cash and counted in realized gain.
- For shares outside income goals, US holdings reinvest automatically. Indian holdings record the dividend as cash, counted in realized gain.
- Dividends counted in realized gain always appear on their own line, separate from gains on sales.
- Dividends and reinvested lots can be edited to match the broker, since the actual amount, price or tax withheld may differ.

### Reports

- **Dividend income**: by stock, month and portfolio.
- **Realized gains**: gains on sales, split into short and long term.
- **Performance summary**: start value, end value, money added and return.
- Each report runs for a calendar year (January to December) or an Indian financial year (April to March).
- The split follows US rules: held for more than one year is long term. Reports are for information only, not for filing taxes.

## Live data

- Plain background jobs fetch prices, dividends, exchange rates and news, each independently of the others. They do not use AI.
- With no internet, the app keeps working on the last saved data and shows when it was last updated. If one job fails, the others still run, and saved data is never lost.
- Prices and dividends can also be entered by hand.
- The data source must be easy to swap, without changing the rest of the app.
- Free sources come first. Any paid subscription must cost no more than $5 a month.

## Sections

- **Dashboard**, the landing page: how are my investments performing. It should be visually stunning, with at least a line chart, a bar chart, a visual of the allocation across portfolios, and progress towards goals. Which figures each one shows, and how, is the designer's call.
- **Goals**: all goals, with US and Indian goals listed separately, showing their name, performance and the balance remaining to the target, if it has one. A goal that has passed its target is highlighted in a different color to show it is complete. Selecting a goal shows its target, where it is now, whether it is on track, and its chart. An Indian goal shows its value and gains over time instead, with no on-track status.
- **Portfolio**: all holdings grouped by portfolio, with cost basis, day's gain, day's gain %, unrealized gain, unrealized gain %, realized gain and realized gain %. I can record a buy or a sell, create a portfolio, add holdings to it and move holdings between portfolios. A board shows one column per portfolio, and dragging a stock to another column moves it and updates both totals.
- **Income**: income goals, with dividends received, upcoming dividends where known, and the reinvest setting.
- **News**: recent news for the stocks I hold, each marked positive, neutral or negative. The marking is a simple word score worked out on this computer, so it is a rough guide.
- **Reports**: the three reports above.
- **Audit**: a log of everything done in the site.
- **Calculators**: a Compound Interest Calculator and a Loan Amortization Schedule.

Every table in the site has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. Deleting asks first, and says what will happen to the records linked to the one being deleted. The audit log is the exception: its automatic entries cannot be edited or deleted.

## Kinds of record

- **Holding**: the main record. A stock or ETF, its exchange, currency and portfolio.
- **Transaction**: a buy or sell, with its lots.
- **Dividend**: the holding, dates, amount, currency, and whether it was reinvested or kept as cash.
- **Goal**: name, market (US or India), type (standard or income), reinvest setting for income goals, and, for US goals, investment amount and currency, interest rate, target years and biweekly contribution. Also the shares assigned to it.
- **Portfolio**: name and its holdings. Cost basis is worked out from the lots.
- **Audit**: something that happened and when. Type (portfolio, goal, holding), the holding it relates to, a description, and optionally a follow-up date and whether it's done.
- **Currency**: the list of currencies, and saved exchange rates.
- Other related records, such as prices and news.

## Sample data

The app comes with realistic sample data, including saved prices and news, so every screen looks alive the first time it starts, even offline. It includes US stocks, Indian stocks, ETFs and dividend income ETFs.

## Look and feel

The look follows the brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows. It needs internet only to refresh live data.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.

### Not in the MVP

- Sign-in, user accounts or several users
- Dark mode, or a layout for phones
- AI features
- Intraday calls, or placing trades
- Direct connections to brokers
- Email, calendar or phone integrations
- Currencies other than USD and INR
- Reports beyond the three above

## Success criteria

1. Someone non-technical can start the app with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Portfolios, goals and holdings can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first. The reset command brings back the sample data.
3. Goals are clearly visible, and I can tell at a glance which US goals are on track. Selecting a US goal shows its target, where it is now and how far ahead or behind it is.
4. Dragging a stock to another portfolio moves it and updates both portfolios' totals. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh.
5. The dashboard's figures match the data, and reflect goals, holdings and changes in value.
6. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart, a visual of the allocation, and goal progress.
7. With the internet off, every screen still works on saved data. With it on, prices, dividends, exchange rates and news refresh.
8. After a month of real use:
   - It has replaced my spreadsheets, with all India and US holdings in one place.
   - Quantities, cost and gains in each holding's original currency match my broker statements, apart from small rounding differences.
   - Every dividend received is recorded, and upcoming ones are shown where the data source provides them.
9. Before it's called done, someone has used it end to end in a real browser, the way an investment portfolio manager would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## Research findings (27 December 2026)

| Need | Choice | Why |
|---|---|---|
| Prices and dividends, US and India | `yfinance` (free, no key) | Tested on 7 tickers across NSE, BSE and the US. Recent prices came back for all 7, and dividend history for all but NIFTYBEES. |
| USD/INR rates | Frankfurter (free, no key) | Tested, including a past date. |
| News | `yfinance` | Tested. Good for US stocks, patchy for India: ITC returned nothing, and some headlines were off-topic. |

Ruled out:

- **Google Sheets**: `GOOGLEFINANCE` has no dividend data, and its historical prices cannot be read through the Sheets API.
- **Existing MCP servers**: several cover Indian stocks, such as nse-bse-mcp and Tapetide. None was confirmed to cover the US as well.
- **EODHD**: its cheapest paid plan is $19.99 a month, over the $5 limit. Its free plan allows 20 calls a day, too few for 50 to 200 holdings.

Known limits:

- `yfinance` is unofficial. It can be rate limited or stop working without notice, so prices are fetched in batches, and news and dividends once a day.
- It gives ex-dividend dates, not declaration dates, and gave no upcoming date for the US ETFs tested. The app therefore applies the reinvest setting in force when it first records a dividend.

## To decide before going live

- **Data source**: Yahoo's data is intended for personal use, and requests from a cloud server may be limited more. Review its terms and the alternatives before deploying or adding family members.
- **US tax figures**: US tax reporting generally uses the exchange rate on each transaction's date, not today's. Check this, and the treatment of Indian funds, with a tax adviser before using any report for taxes.

## Sources

- [yfinance](https://github.com/ranaroussi/yfinance)
- [GOOGLEFINANCE help](https://support.google.com/docs/answer/3093281?hl=en)
- [EODHD pricing](https://eodhd.com/pricing)
- [Frankfurter docs](https://www.frankfurter.dev/docs/)
- [nse-bse-mcp](https://github.com/vanshikaaa01/nse-bse-mcp)
- [Tapetide MCP](https://github.com/Tapetide-hq/tapetide-stock-research-mcp)
