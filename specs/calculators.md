# Calculators

Read with `common.md`.

## Purpose

Two quick calculators for planning. They use no saved data and save nothing.

## Requirements

- **CALC-1** Compound interest calculator: starting amount, regular contribution and how often, yearly rate, years, and how often interest compounds.
- **CALC-2** It shows the final amount, total paid in and interest earned, with a chart and a table by year.
- **CALC-3** Loan amortization schedule: loan amount, yearly rate, years and first payment month.
- **CALC-4** It shows the monthly payment, total interest and payoff month, with a chart and a table of every payment.
- **CALC-5** Results update while typing.
- **CALC-6** Each calculator has its own choice of USD or INR, which only changes how amounts are shown. Nothing is converted.

## Design

### Screen

```text
Calculators
[ Compound interest | Loan schedule ]

Starting amount  [10,000]        Final amount   $58,785.61
Contribution     [200] monthly   Paid in        $34,000.00
Yearly rate      [8] %           Interest       $24,785.61
Years            [10]
Compounds        [Monthly]       [stacked columns by year: paid in, interest]
```

Inputs are on the left and results on the right. The table is below. Both calculators open with example values, so the results are never empty.

- **Compound chart**: stacked columns by year, paid in (Sea Green) and interest (Marigold).
- **Loan chart**: stacked columns by year, principal (Sea Green) and interest (Coral).
- The loan table can be shown by month or by year.

### Compound interest

- Compounding: yearly, quarterly, monthly or daily (365). Contributions: none, biweekly (26 a year), monthly or yearly, added at the end of each period.
- When the two differ, the rate for one contribution period is `(1 + rate / n) ^ (n / m) - 1`, for `n` compounding and `m` contribution periods a year.
- This is a standard calculator. It does not use the goal rule of simple interest in the first year, and a note says goal targets may differ slightly.

### Loan schedule

- Monthly payment: `P x i / (1 - (1 + i) ^ -n)`, where `i` is the yearly rate / 12 and `n` the number of months. At 0%, it is `P / n`.
- The payment and each month's interest are rounded to 2 decimals. The last payment is adjusted so the balance ends at exactly zero.

### Code

Both are plain TypeScript functions in `frontend/src/sections/calculators/`, using a decimal library for the loan schedule. There is no API and no table in the database.

## Edge cases

- Limits: amounts from 0 to 1,000,000,000,000, rate 0 to 100%, years 1 to 50. The loan amount must be above zero.
- With an invalid input, the last valid results stay, dimmed, and the field says what to fix.

## Worked examples

| Calculator | Input | Result |
|---|---|---|
| Compound | 10,000 to start, 200 monthly, 8%, monthly compounding, 10 years | Final 58,785.61, paid in 34,000.00, interest 24,785.61 |
| Loan | 300,000 at 6% for 30 years | Payment 1,798.65, first month's interest 1,500.00 and principal 298.65, last payment 1,800.09, total interest 347,515.44 |

## Done when

- Both worked examples give these exact figures.
- The loan balance ends at 0.00 for 0%, 6% and 14%, over 1, 15 and 30 years.
- Both work offline and with a keyboard only.
