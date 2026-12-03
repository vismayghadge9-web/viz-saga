-- VIZ SAGA: Razorpay test-mode membership order ledger.
-- Review and run this migration in Supabase SQL Editor before testing payments.
-- This table records test transactions only; it does not grant membership benefits.

create table if not exists public.razorpay_membership_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  plan text not null check (plan in ('plus','pro')),
  duration_months integer not null check (duration_months in (1,3,6,12)),
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'created' check (status in ('created','verified','failed')),
  payment_status text,
  environment text not null default 'test' check (environment = 'test'),
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

alter table public.razorpay_membership_orders enable row level security;
revoke all on public.razorpay_membership_orders from anon, authenticated;
-- All reads/writes are performed by the server using SUPABASE_SECRET_KEY.
-- No client-side policy is intentionally provided.
create index if not exists razorpay_membership_orders_user_created_idx
  on public.razorpay_membership_orders(user_id, created_at desc);
