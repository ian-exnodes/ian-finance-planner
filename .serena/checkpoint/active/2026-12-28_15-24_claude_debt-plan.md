# Checkpoint: claude — 2026-12-28 15:24 +07 — debt payoff plan

Date: 2026-12-28
Time: 15:24 +07
Author/Agent: claude
Branch: feat/debt-plan (from main)
Commit: 8dce617
Topic: Snowball / Avalanche payoff plan

## What was done

-   Nullable `interest_rate` (% per year) on installments and credit_cards; optional field in both dialogs
-   Pure `simulatePayoff(debts, extra, strategy)` and `buildPayoffDebts` in src/lib/calculations/debt-payoff.ts
-   Page `/debt-plan`: extra-payment input, 3 strategy cards (payoff month, interest, total), balance chart, per-debt payoff month

## Files changed

-   supabase/migrations/20261228000003_interest_rate.sql
-   src/lib/calculations/debt-payoff.ts + test, index.ts, src/types/index.ts
-   src/features/debt-plan/**, src/app/(app)/debt-plan/page.tsx, nav items
-   installments and credit-cards: schemas, repository, dialog; docs/03-DATABASE.md

## Current state

-   working; pushed, no PR opened

## Verified

-   lint, typecheck, build pass; 24/24 unit tests (21 for the simulation, incl. 0% interest and extra payment)
-   UI exercised against a local mock backend; rates saved through both dialogs
-   Migration checked on embedded Postgres (PGlite) only
-   Trial merge of all five branches into main: no conflicts, 100/100 tests, build passes

## Next steps

-   Apply migration `20261228000003` before deploying: saving an installment or card sends `interest_rate`

## Blockers / Risks

-   Card minimum payment is an assumption: max(5% of balance, 100,000 đ), fixed over time
-   Month 1 is the current month and is not linked to the paid marks from feat/payment-tracking
-   Existing issue on main: the installment dialog has no height cap on desktop, so Save is cut off on short screens
