-- Recurring monthly income (salary etc.) used to project months that have
-- no actual row in public.incomes yet.

create table public.recurring_incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  amount numeric not null default 0 check (amount >= 0),
  start_month text not null check (start_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  end_month text check (end_month is null or end_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recurring_incomes_month_order
    check (end_month is null or end_month >= start_month)
);

create index recurring_incomes_user_start_month_idx
  on public.recurring_incomes(user_id, start_month);

create trigger set_updated_at
before update on public.recurring_incomes
for each row execute function public.set_updated_at();

alter table public.recurring_incomes enable row level security;

create policy "Users can view own recurring_incomes"
on public.recurring_incomes
for select
using (auth.uid() = user_id);

create policy "Users can insert own recurring_incomes"
on public.recurring_incomes
for insert
with check (auth.uid() = user_id);

create policy "Users can update own recurring_incomes"
on public.recurring_incomes
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own recurring_incomes"
on public.recurring_incomes
for delete
using (auth.uid() = user_id);
