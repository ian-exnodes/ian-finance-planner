-- One row = one period ("kỳ") of a fixed cost or an installment that the
-- user has marked as paid. No row means the period is still unpaid.
-- Credit card statements are not stored here: their paid state already lives
-- on public.credit_transactions.paid.

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in ('fixed_cost', 'installment')),
  -- id of the fixed_costs / installments row; no foreign key because the
  -- target table depends on source_type
  source_id uuid not null,
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  amount numeric not null check (amount >= 0),
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_user_source_month_key
    unique (user_id, source_type, source_id, month)
);

create index payments_user_month_idx on public.payments(user_id, month);

create trigger set_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

alter table public.payments enable row level security;

create policy "Users can view own payments"
on public.payments
for select
using (auth.uid() = user_id);

create policy "Users can insert own payments"
on public.payments
for insert
with check (auth.uid() = user_id);

create policy "Users can update own payments"
on public.payments
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own payments"
on public.payments
for delete
using (auth.uid() = user_id);

-- Paid marks go away together with the fixed cost / installment they belong
-- to. The function runs as the deleting user, so RLS still applies.
create or replace function public.delete_payments_for_source()
returns trigger
language plpgsql
as $$
begin
  delete from public.payments
  where source_type = tg_argv[0] and source_id = old.id;
  return old;
end;
$$;

create trigger delete_payments
after delete on public.fixed_costs
for each row execute function public.delete_payments_for_source('fixed_cost');

create trigger delete_payments
after delete on public.installments
for each row execute function public.delete_payments_for_source('installment');
