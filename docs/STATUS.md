# Status

## Done

- 27 December 2026: Researched data sources, agreed the scope, and updated `docs/intent.md`.
- 27 December 2026: Wrote the draft MVP specification in `specs/`. Start with `specs/spec.md`. No code yet.
- 27 December 2026: Made three dashboard mockups with screenshots in `docs/mockups/` (A charts, B plain statement, C holdings map). Invented figures, not app code. Deleted later that day; only `final/` is kept.
- 27 December 2026: Made the final clickable mockup of all screens in `docs/mockups/final/` (open `index.html`), with screenshots. It mixes parts of A, B and C.
- 27 December 2026: Simplified goal setup in the mockup and `specs/goals.md`: the invested amount comes from the assigned shares, and there is no biweekly amount.
- 27 December 2026: "Edit goal" now changes only basic details; shares are changed with "Assign shares" on the goal page (mockup and `specs/goals.md`).
- 27 December 2026: A US goal's yearly rate is now calculated from its stocks' past returns, not typed (mockup, with invented returns, and `specs/goals.md`).
- 27 December 2026: Updated `docs/intent.md`, `specs/common.md` and `specs/live-data.md` to match the new goal setup, including 5 years of price history.
- 27 December 2026: "Assign shares" is now a dropdown and a quantity, and shares can be moved between goals (mockup and `specs/goals.md`).
- 27 December 2026: In the mockup, "Add holding" now records the first purchase (quantity, date, price paid), and the Portfolio table's columns can be rearranged. `specs/portfolio.md` now covers both.
- 27 December 2026: In the mockup, "Add holding" fills in the name and latest price when a symbol is entered, using invented sample prices (also in `specs/portfolio.md`).
- 27 December 2026: Wrote the implementation plan in `docs/plan.md` (phases, token estimates, risks, tests).

## Next

- Review the final mockup, then update `specs/dashboard.md` to match it (tabs, 1M to All periods, waffle allocation, goal views, dividend calendar).
- Review the concerns at the top of `specs/spec.md`, and decide numbers 1 to 5.
- Install Node.js 24 or later. This computer has 22.16.0, which is older than `docs/TECH_STACK.md` allows.
- Build in the order given in `specs/spec.md`.
