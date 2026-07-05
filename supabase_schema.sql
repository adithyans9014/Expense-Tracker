-- =========================================================================
-- EXPENSE TRACKER PRO - SUPABASE DATABASE SCHEMA
-- =========================================================================
-- Paste this script in the Supabase SQL Editor to initialize your tables, RLS, and triggers.

-- 1. Helper function for handling updated_at timestamps
create or replace function handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- =========================================================================
-- 2. TRANSACTIONS TABLE
-- =========================================================================
create table if not exists public.transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid() not null,
  name text not null,
  amount numeric(12, 2) not null,
  category text not null,
  date date not null default current_date,
  payment_method text,
  notes text,
  type text not null check (type in ('income', 'expense')),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Enable RLS
alter table public.transactions enable row level security;

-- Create Policies
create policy "Users can view their own transactions"
  on public.transactions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own transactions"
  on public.transactions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own transactions"
  on public.transactions for update
  using (auth.uid() = user_id);

create policy "Users can delete their own transactions"
  on public.transactions for delete
  using (auth.uid() = user_id);

-- Trigger for updated_at
create trigger update_transactions_updated_at
  before update on public.transactions
  for each row execute function handle_updated_at();


-- =========================================================================
-- 3. BUDGETS TABLE (Stores monthly budgets)
-- =========================================================================
create table if not exists public.budgets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid() not null,
  amount numeric(12, 2) not null,
  month integer not null check (month >= 0 and month <= 11),
  year integer not null check (year > 2000),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint unique_user_month_year unique (user_id, month, year)
);

-- Enable RLS
alter table public.budgets enable row level security;

-- Create Policies
create policy "Users can view their own budgets"
  on public.budgets for select
  using (auth.uid() = user_id);

create policy "Users can insert their own budgets"
  on public.budgets for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own budgets"
  on public.budgets for update
  using (auth.uid() = user_id);

create policy "Users can delete their own budgets"
  on public.budgets for delete
  using (auth.uid() = user_id);

-- Trigger for updated_at
create trigger update_budgets_updated_at
  before update on public.budgets
  for each row execute function handle_updated_at();


-- =========================================================================
-- 4. SAVINGS GOALS TABLE (Stores active savings goals)
-- =========================================================================
create table if not exists public.savings_goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid() not null,
  name text not null,
  target numeric(12, 2) not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint unique_user_savings_goal unique (user_id)
);

-- Enable RLS
alter table public.savings_goals enable row level security;

-- Create Policies
create policy "Users can view their own savings goal"
  on public.savings_goals for select
  using (auth.uid() = user_id);

create policy "Users can insert their own savings goal"
  on public.savings_goals for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own savings goal"
  on public.savings_goals for update
  using (auth.uid() = user_id);

create policy "Users can delete their own savings goal"
  on public.savings_goals for delete
  using (auth.uid() = user_id);

-- Trigger for updated_at
create trigger update_savings_goals_updated_at
  before update on public.savings_goals
  for each row execute function handle_updated_at();


-- =========================================================================
-- 5. RECURRING TRANSACTIONS TABLE
-- =========================================================================
create table if not exists public.recurring_transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid() not null,
  name text not null,
  amount numeric(12, 2) not null,
  category text not null,
  frequency text not null,
  type text not null check (type in ('income', 'expense')),
  active boolean default true not null,
  last_processed timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Enable RLS
alter table public.recurring_transactions enable row level security;

-- Create Policies
create policy "Users can view their own recurring transactions"
  on public.recurring_transactions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own recurring transactions"
  on public.recurring_transactions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own recurring transactions"
  on public.recurring_transactions for update
  using (auth.uid() = user_id);

create policy "Users can delete their own recurring transactions"
  on public.recurring_transactions for delete
  using (auth.uid() = user_id);

-- Trigger for updated_at
create trigger update_recurring_transactions_updated_at
  before update on public.recurring_transactions
  for each row execute function handle_updated_at();
