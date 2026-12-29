# Checkpoint: claude — 2026-12-28 15:22 +07 — payment calendar and paid tracking

Date: 2026-12-28
Time: 15:22 +07
Author/Agent: claude
Branch: feat/payment-tracking (stacked on feat/payment-calendar)
Commit: e289ba3 (feature), f8f80eb (parent branch feature)
Topic: /calendar page, "Sắp đến hạn" tile, .ics export, per-period paid marks

## What was done

-   `getUpcomingPayments(from, days)` from due_day of fixed costs, active installments, card statements; day 29–31 clamps to month end
-   Page `/calendar` with month grid and `/calendar/export` (.ics, 12 months, 2-day reminder)
-   Table `payments` (unique per user + source + month, RLS, cleanup triggers); checkbox in lists and tables
-   Tile "Cần trả tháng này" split into paid / remaining / overdue

## Files changed

-   supabase/migrations/20261228000002_payments.sql
-   src/lib/calculations/{upcoming-payments,ics,payment-status,dates}.ts + tests
-   src/features/calendar/**, src/features/payments/**, src/app/(app)/calendar/**
-   dashboard page and summary cards, fixed-costs and installments tables, nav items, docs/03-DATABASE.md

## Current state

-   working; pushed, no PR opened

## Verified

-   lint, typecheck, build pass; 44/44 unit tests on this branch (28/28 on the parent)
-   Tick and untick persist across reload (local mock backend); .ics parsed with a calendar library
-   Migration and triggers checked on embedded Postgres (PGlite) only

## Next steps

-   Apply migration `20261228000002` on the real database before deploying
-   Open the exported .ics in a real calendar app once

## Blockers / Risks

-   Card statements take their paid state from `credit_transactions.paid`, not from `payments`
-   "Tiền còn lại" and the debt ratio still exclude paid card transactions (behaviour unchanged from main)
-   Stacked branch: merge this branch alone (it contains the parent) or use merge commits, not squash per branch
