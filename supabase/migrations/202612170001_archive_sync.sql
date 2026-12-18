-- Durable archive sync, layered on 202611290001_owner_access.sql.
-- Run the owner-access migration first (it creates public.profiles + RLS),
-- then this one. Safe to re-run.
--
-- The app state is a single versioned JSON document (profile + interview
-- threads + companion chat), so it syncs as one row per owner. The
-- normalized journeys/responses tables from the first migration remain the
-- target schema for invitations/sharing; this table is what makes entries
-- survive cache clears and device switches today, with merging by message
-- id on the client.

create table if not exists public.pocketme_archives (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.pocketme_archives enable row level security;

drop policy if exists "owners manage their archive" on public.pocketme_archives;
create policy "owners manage their archive"
  on public.pocketme_archives
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
