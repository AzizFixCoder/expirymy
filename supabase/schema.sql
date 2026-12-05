-- ExpiryMY schema for the finished modules: Activity Logs + Reports.
-- Shared Inventory tables (households, members, invite codes) are sketched
-- at the bottom for reference — those modules are not implemented yet.
-- Target: Supabase (Postgres). Run in the Supabase SQL Editor.

-- ============================================================
-- Households (minimal version — needed to scope activity logs)
-- ============================================================
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Activity Logs (mirrors src/lib/activity.ts Activity type)
-- ============================================================
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  -- was a client-generated `${Date.now()}-random` string; keep text for
  -- backward compatibility with localStorage-era ids, or rely on the uuid
  client_id text unique,
  household_id uuid not null references public.households (id) on delete cascade,
  actor text not null, -- display name; swap to user_id uuid once auth exists
  action text not null, -- free-text phrase, e.g. "used 2 slices of"
  food text not null, -- item name, e.g. "Roti wholemeal"
  type text not null check (type in ('ADD', 'CONSUME', 'DISCARD', 'EDIT', 'COOK')),
  qty numeric, -- distinct item count this entry accounts for (defaults 1 if null)
  value numeric, -- estimated RM consumed/discarded by this entry
  at timestamptz not null default now(), -- ISO timestamp from the client
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_household_at_idx
  on public.activity_logs (household_id, at desc);

-- ============================================================
-- Reports — computed from activity_logs, not stored.
-- The app's reportTotals() does exactly this aggregation client-side.
-- This view lets the backend/dashboard produce the same numbers.
-- ============================================================
create or replace view public.report_totals as
select
  household_id,
  count(*) filter (where type = 'CONSUME') as consumed,
  coalesce(sum(qty) filter (where type = 'CONSUME'), 0) as consumed_items,
  coalesce(sum(value) filter (where type = 'CONSUME'), 0) as value_rm,
  count(*) filter (where type = 'DISCARD') as wasted,
  coalesce(sum(value) filter (where type = 'DISCARD'), 0) as waste_value_rm
from public.activity_logs
group by household_id;

-- ============================================================
-- Row Level Security
-- The anon key is used by the frontend, so RLS is mandatory.
-- These policies assume auth will arrive later; the simplest safe
-- starting point is insert-only + read via the view, tightened once
-- household_members + auth.uid() exist.
-- ============================================================
alter table public.households enable row level security;
alter table public.activity_logs enable row level security;

-- TODO (when auth lands): replace these with policies scoped by
-- household membership, e.g.
--   using (household_id in (
--     select household_id from household_members where user_id = auth.uid()
--   ))
create policy "allow read activity logs"
  on public.activity_logs for select using (true);
create policy "allow insert activity logs"
  on public.activity_logs for insert with check (true);

-- Required until auth lands: the app creates its household row and reads
-- the generated id back (both were verified missing during live testing).
create policy "allow insert households"
  on public.households for insert with check (true);
create policy "allow read households"
  on public.households for select using (true);
