-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New query).

create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  categories jsonb  not null default '[]'::jsonb,
  gear       text[] not null default '{}',
  blocked    text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.suggestion_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity_id text not null,
  category    text not null,
  outcome     text not null check (outcome in ('accepted', 'skipped')),
  skip_reason text check (skip_reason in ('too-tired', 'no-time', 'cant-here', 'too-expensive', 'not-feeling-it', 'never')),
  context     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists suggestion_events_user_time on public.suggestion_events (user_id, created_at desc);

create table if not exists public.completions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity_id  text not null,
  category     text not null,
  minutes      integer check (minutes is null or (minutes > 0 and minutes <= 1440)),
  note         text check (note is null or char_length(note) <= 1000),
  completed_at timestamptz not null default now()
);
create index if not exists completions_user_time on public.completions (user_id, completed_at desc);

-- Row-level security: each user can only see and change their own rows.
alter table public.profiles          enable row level security;
alter table public.suggestion_events enable row level security;
alter table public.completions       enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own events" on public.suggestion_events;
create policy "own events" on public.suggestion_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own completions" on public.completions;
create policy "own completions" on public.completions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
