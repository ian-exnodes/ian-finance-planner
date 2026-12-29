-- Optional yearly interest rate (% per year) for the debt payoff plan.
-- Null means "not set" and is treated as 0% by the simulation.

alter table public.installments
  add column interest_rate numeric check (interest_rate >= 0);

alter table public.credit_cards
  add column interest_rate numeric check (interest_rate >= 0);
