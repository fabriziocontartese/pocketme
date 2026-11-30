-- Archive ownership is enforced by the database, never by client-side state.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 120),
  created_at timestamptz not null default now()
);

create table if not exists public.journeys (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  audience text not null,
  interview_style text not null default 'gentle' check (interview_style in ('gentle', 'direct', 'reflective')),
  focus text not null default '',
  current_step integer not null default 1 check (current_step between 1 and 30),
  created_at timestamptz not null default now()
);

create table if not exists public.journey_questions (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  step_number integer not null check (step_number between 1 and 30),
  opening_question text not null,
  completed_at timestamptz,
  unique (journey_id, step_number)
);

create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  journey_question_id uuid not null references public.journey_questions(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  response_kind text not null check (response_kind in ('opening', 'follow_up_one', 'follow_up_two')),
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now()
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  purchaser_id uuid references public.profiles(id) on delete set null,
  recipient_email text not null,
  token_hash text unique not null,
  accepted_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.archive_access (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  grantee_id uuid not null references public.profiles(id) on delete cascade,
  granted_by uuid not null references public.profiles(id) on delete cascade,
  revoked_at timestamptz,
  unique (journey_id, grantee_id)
);

alter table public.profiles enable row level security;
alter table public.journeys enable row level security;
alter table public.journey_questions enable row level security;
alter table public.responses enable row level security;
alter table public.invitations enable row level security;
alter table public.archive_access enable row level security;

create policy "people manage their own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "owners manage journeys" on public.journeys for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owners manage their questions" on public.journey_questions for all using (exists (select 1 from public.journeys j where j.id = journey_id and j.owner_id = auth.uid())) with check (exists (select 1 from public.journeys j where j.id = journey_id and j.owner_id = auth.uid()));
create policy "owners manage their responses" on public.responses for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owners manage grants" on public.archive_access for all using (granted_by = auth.uid()) with check (granted_by = auth.uid());
create policy "grantees can read active grants" on public.archive_access for select using (grantee_id = auth.uid() and revoked_at is null);

-- Invitations are redeemed only through a server-side service-role endpoint.
