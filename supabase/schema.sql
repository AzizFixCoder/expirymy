-- ExpiryMY cloud sync. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- One row per user holding their kitchen as JSON. Row Level Security makes
-- sure each signed-in user can only read and write their own row.

create table if not exists public.kitchen_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.kitchen_data enable row level security;

drop policy if exists "read own kitchen" on public.kitchen_data;
create policy "read own kitchen" on public.kitchen_data
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "add own kitchen" on public.kitchen_data;
create policy "add own kitchen" on public.kitchen_data
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "update own kitchen" on public.kitchen_data;
create policy "update own kitchen" on public.kitchen_data
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "delete own kitchen" on public.kitchen_data;
create policy "delete own kitchen" on public.kitchen_data
  for delete to authenticated using ((select auth.uid()) = user_id);
