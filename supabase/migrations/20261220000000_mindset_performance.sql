-- Mindset and performance: user-owned sport psychology records.
-- Safe to run more than once. Every row is tied to auth.uid() through row level security.
-- These tables extend Myo. They do not replace rd_docs, session-mode tables, notes, or calendar storage.

create table if not exists public.mental_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  motivation smallint not null check (motivation between 1 and 5),
  confidence smallint not null check (confidence between 1 and 5),
  focus smallint not null check (focus between 1 and 5),
  stress smallint not null check (stress between 1 and 5),
  mental_fatigue smallint not null check (mental_fatigue between 1 and 5),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.mental_exercise_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise_id text not null,
  category text not null,
  duration_sec integer,
  reflection text,
  completed_at timestamptz not null default now()
);

create table if not exists public.performance_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  workout_id text,
  workout_name text,
  mental_before smallint check (mental_before between 1 and 5),
  confidence smallint check (confidence between 1 and 5),
  focus smallint check (focus between 1 and 5),
  perceived_effort smallint check (perceived_effort between 1 and 10),
  emotional_response text,
  satisfaction smallint check (satisfaction between 1 and 5),
  went_well text,
  could_improve text,
  reflection text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  kind text not null default 'training' check (kind in ('training', 'competition')),
  lift text,
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  competition_date date,
  remind_at timestamptz,
  notes text,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.psych_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  detail text,
  target_date date,
  status text not null default 'active' check (status in ('active', 'done', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_prep (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  competition_date date,
  checklist jsonb not null default '{}'::jsonb,
  attempts jsonb not null default '{}'::jsonb,
  notes text,
  updated_at timestamptz not null default now(),
  unique (user_id)
);

alter table public.mental_checkins enable row level security;
alter table public.mental_exercise_completions enable row level security;
alter table public.performance_journal enable row level security;
alter table public.competition_routines enable row level security;
alter table public.competition_reminders enable row level security;
alter table public.psych_goals enable row level security;
alter table public.competition_prep enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'mental_checkins',
    'mental_exercise_completions',
    'performance_journal',
    'competition_routines',
    'competition_reminders',
    'psych_goals',
    'competition_prep'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || ': read own', t);
    execute format('drop policy if exists %I on public.%I', t || ': insert own', t);
    execute format('drop policy if exists %I on public.%I', t || ': update own', t);
    execute format('drop policy if exists %I on public.%I', t || ': delete own', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t || ': read own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t || ': insert own', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t || ': update own', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t || ': delete own', t);
  end loop;
end $$;

create index if not exists mental_checkins_user_date on public.mental_checkins (user_id, date desc);
create index if not exists mental_exercise_completions_user_done on public.mental_exercise_completions (user_id, completed_at desc);
create index if not exists performance_journal_user_date on public.performance_journal (user_id, date desc);
create index if not exists competition_reminders_user_date on public.competition_reminders (user_id, competition_date);
