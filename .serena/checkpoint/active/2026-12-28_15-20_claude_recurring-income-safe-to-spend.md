# Checkpoint: claude — 2026-12-28 15:20 +07 — recurring income, forecast, safe-to-spend

Date: 2026-12-28
Time: 15:20 +07
Author/Agent: claude
Branch: feat/safe-to-spend (stacked on feat/recurring-income-forecast)
Commit: 49157ea (feature), c3ff4bf (parent branch feature)
Topic: Recurring income + 12-month forecast, safe-to-spend tile, earliest safe purchase month

## What was done

-   Table `recurring_incomes` (new migration); months without a real income row use recurring items (`isProjected`)
-   Dashboard covers 2 past + 12 future months; forecast months drawn dashed; tile "Tháng rủi ro sắp tới"
-   Tile "Có thể tiêu" with per-day amount; wishlist shows "Sớm nhất mua an toàn: MM/YYYY"
-   Vitest added (`npm run test`)

## Files changed

-   supabase/migrations/20261228000001_recurring_incomes.sql
-   src/lib/calculations/{cashflow,forecast,debt-ratio,dates,safe-to-spend,wishlist}.ts + tests
-   src/features/recurring-income/**, src/features/dashboard/**, src/features/wishlist/**
-   src/features/seed/{data,actions}.ts, docs/03-DATABASE.md, docs/05-TASKLIST.md

## Current state

-   working; pushed, no PR opened

## Verified

-   lint, typecheck, build pass; 44/44 unit tests on this branch (17/17 on the parent)
-   UI exercised against a local mock backend with seed data
-   Migration applied on embedded Postgres (PGlite) only

## Next steps

-   Apply migration `20261228000001` on the real database before deploying
-   Merge order: this lineage, then feat/payment-tracking, then feat/debt-plan

## Blockers / Risks

-   Stacked branch: squash-merging the parent first, then this one, conflicts in 6 files. Merge this branch alone (it contains the parent) or use merge commits
-   Migration never ran against the real Supabase project
