-- ============================================================================
-- Personal Growth Planner - Full Schema
-- ============================================================================
-- Run this once in: Supabase Dashboard > SQL Editor > New Query > Paste > Run
--
-- Includes tables for ALL milestones (M1-M5). M1 only uses:
--   profiles, projects, tasks, tags (denormalized on tasks)
-- M2 adds: habits, habit_logs, goals
-- M3 adds: journal_entries, focus_sessions, mits
-- M4 adds: weekly_reviews, achievements
-- M5 adds: time_entries, templates
--
-- All tables are protected by Row Level Security (RLS): a user can ONLY
-- read, insert, update, and delete their own rows.
-- ============================================================================

-- ============================================================================
-- 1. PROFILES (extends auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  accent_color text default '#4f46e5',
  theme text default 'system' check (theme in ('light', 'dark', 'system')),
  default_view text default 'inbox',
  week_start int default 1 check (week_start in (0, 1)),
  settings jsonb default '{}'::jsonb,
  life_areas text[] default array['Health', 'Career', 'Relationships', 'Finance', 'Fun', 'Growth', 'Environment'],
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- ============================================================================
-- 2. PROJECTS
-- ============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  color text not null default '#4f46e5',
  order_idx int not null default 0,
  is_system boolean not null default false,
  life_area text,
  archived boolean not null default false,
  created_at timestamptz default now()
);

create index if not exists projects_user_idx on public.projects(user_id);

alter table public.projects enable row level security;

drop policy if exists "Users manage own projects" on public.projects;
create policy "Users manage own projects" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 3. TASKS
-- ============================================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  description text default '',
  completed boolean not null default false,
  created_at timestamptz default now(),
  completed_at timestamptz,
  project_id uuid references public.projects on delete set null,
  priority text not null default 'none' check (priority in ('none', 'low', 'medium', 'high', 'urgent')),
  due_date date,
  due_time time,
  recurring jsonb,
  reminder_minutes_before int default 0,
  status text not null default 'backlog' check (status in ('backlog', 'today', 'progress', 'done')),
  order_idx bigint not null default 0,
  tags text[] not null default '{}',
  subtasks jsonb not null default '[]'::jsonb,
  life_area text,
  goal_id uuid,
  energy text check (energy in ('low', 'medium', 'high')),
  estimate_minutes int,
  updated_at timestamptz default now()
);

create index if not exists tasks_user_idx on public.tasks(user_id);
create index if not exists tasks_user_completed_idx on public.tasks(user_id, completed);
create index if not exists tasks_user_due_idx on public.tasks(user_id, due_date);
create index if not exists tasks_user_project_idx on public.tasks(user_id, project_id);
create index if not exists tasks_user_status_idx on public.tasks(user_id, status);
create index if not exists tasks_user_goal_idx on public.tasks(user_id, goal_id);

alter table public.tasks enable row level security;

drop policy if exists "Users manage own tasks" on public.tasks;
create policy "Users manage own tasks" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 4. HABITS (M2)
-- ============================================================================
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  description text default '',
  color text default '#10b981',
  icon text default '✓',
  frequency text not null default 'daily' check (frequency in ('daily', 'weekly', 'custom')),
  target_count int not null default 1,
  days_of_week int[] default '{}',
  reminder_time time,
  life_area text,
  archived boolean not null default false,
  order_idx int not null default 0,
  created_at timestamptz default now()
);

create index if not exists habits_user_idx on public.habits(user_id);

alter table public.habits enable row level security;

drop policy if exists "Users manage own habits" on public.habits;
create policy "Users manage own habits" on public.habits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 5. HABIT LOGS (M2) - one row per completion
-- ============================================================================
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  habit_id uuid not null references public.habits on delete cascade,
  completed_at timestamptz not null default now(),
  log_date date not null default (now() at time zone 'utc')::date,
  note text,
  unique(habit_id, log_date)
);

create index if not exists habit_logs_user_idx on public.habit_logs(user_id);
create index if not exists habit_logs_habit_date_idx on public.habit_logs(habit_id, log_date desc);
create index if not exists habit_logs_user_date_idx on public.habit_logs(user_id, log_date desc);

alter table public.habit_logs enable row level security;

drop policy if exists "Users manage own habit_logs" on public.habit_logs;
create policy "Users manage own habit_logs" on public.habit_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 6. GOALS (M2)
-- ============================================================================
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  description text default '',
  life_area text,
  target_date date,
  status text not null default 'active' check (status in ('active', 'completed', 'abandoned')),
  color text default '#4f46e5',
  order_idx int not null default 0,
  created_at timestamptz default now(),
  completed_at timestamptz
);

create index if not exists goals_user_idx on public.goals(user_id);

alter table public.goals enable row level security;

drop policy if exists "Users manage own goals" on public.goals;
create policy "Users manage own goals" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Now add the FK from tasks.goal_id -> goals.id (goals table must exist first)
alter table public.tasks
  drop constraint if exists tasks_goal_id_fkey;
alter table public.tasks
  add constraint tasks_goal_id_fkey
  foreign key (goal_id) references public.goals(id) on delete set null;

-- ============================================================================
-- 7. JOURNAL ENTRIES (M3) - one per day
-- ============================================================================
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  entry_date date not null,
  mood int check (mood between 1 and 5),
  energy int check (energy between 1 and 5),
  win text default '',
  lesson text default '',
  notes text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, entry_date)
);

create index if not exists journal_user_date_idx on public.journal_entries(user_id, entry_date desc);

alter table public.journal_entries enable row level security;

drop policy if exists "Users manage own journal" on public.journal_entries;
create policy "Users manage own journal" on public.journal_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 8. MITS - Most Important Tasks (M3)
-- ============================================================================
create table if not exists public.mits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  task_id uuid not null references public.tasks on delete cascade,
  mit_date date not null,
  position int not null check (position between 1 and 3),
  completed boolean not null default false,
  created_at timestamptz default now(),
  unique(user_id, mit_date, position)
);

create index if not exists mits_user_date_idx on public.mits(user_id, mit_date);

alter table public.mits enable row level security;

drop policy if exists "Users manage own mits" on public.mits;
create policy "Users manage own mits" on public.mits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 9. FOCUS SESSIONS (M3) - Pomodoro logs
-- ============================================================================
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  task_id uuid references public.tasks on delete set null,
  habit_id uuid references public.habits on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_minutes int not null default 25,
  completed boolean not null default false,
  created_at timestamptz default now()
);

create index if not exists focus_sessions_user_idx on public.focus_sessions(user_id);
create index if not exists focus_sessions_started_idx on public.focus_sessions(user_id, started_at desc);

alter table public.focus_sessions enable row level security;

drop policy if exists "Users manage own focus_sessions" on public.focus_sessions;
create policy "Users manage own focus_sessions" on public.focus_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 10. WEEKLY REVIEWS (M4)
-- ============================================================================
create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  week_starting date not null,
  wins text default '',
  drained text default '',
  drop_next text default '',
  top_three text default '',
  gratitude text default '',
  created_at timestamptz default now(),
  unique(user_id, week_starting)
);

create index if not exists weekly_reviews_user_idx on public.weekly_reviews(user_id);

alter table public.weekly_reviews enable row level security;

drop policy if exists "Users manage own reviews" on public.weekly_reviews;
create policy "Users manage own reviews" on public.weekly_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 11. ACHIEVEMENTS (M4)
-- ============================================================================
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  code text not null,
  earned_at timestamptz default now(),
  unique(user_id, code)
);

create index if not exists achievements_user_idx on public.achievements(user_id);

alter table public.achievements enable row level security;

drop policy if exists "Users read own achievements" on public.achievements;
create policy "Users read own achievements" on public.achievements
  for select using (auth.uid() = user_id);

-- Achievements are inserted by the system (service role) or trigger, not user.
-- Users can read them but not insert/update/delete directly.

-- ============================================================================
-- 12. TIME ENTRIES (M5) - stopwatch logs
-- ============================================================================
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  task_id uuid not null references public.tasks on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_minutes int not null default 0,
  note text default '',
  created_at timestamptz default now()
);

create index if not exists time_entries_user_idx on public.time_entries(user_id);
create index if not exists time_entries_task_idx on public.time_entries(task_id);

alter table public.time_entries enable row level security;

drop policy if exists "Users manage own time_entries" on public.time_entries;
create policy "Users manage own time_entries" on public.time_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 13. TEMPLATES (M5)
-- ============================================================================
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  type text not null check (type in ('project', 'routine', 'goal')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists templates_user_idx on public.templates(user_id);

alter table public.templates enable row level security;

drop policy if exists "Users manage own templates" on public.templates;
create policy "Users manage own templates" on public.templates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Auto-create profile + Inbox project on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display text;
begin
  display := coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, display_name)
  values (new.id, display)
  on conflict (id) do nothing;

  insert into public.projects (user_id, name, color, is_system, order_idx)
  values (new.id, 'Inbox', '#6b7280', true, 0)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-update updated_at on tasks and profiles
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists tasks_touch_updated_at on public.tasks;
create trigger tasks_touch_updated_at
  before update on public.tasks
  for each row execute function public.touch_updated_at();

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists journal_touch_updated_at on public.journal_entries;
create trigger journal_touch_updated_at
  before update on public.journal_entries
  for each row execute function public.touch_updated_at();

-- ============================================================================
-- REALTIME
-- ============================================================================
-- Enable realtime for tables that should sync across tabs/devices
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.projects;
alter publication supabase_realtime add table public.habits;
alter publication supabase_realtime add table public.habit_logs;
alter publication supabase_realtime add table public.goals;
alter publication supabase_realtime add table public.journal_entries;
alter publication supabase_realtime add table public.mits;
alter publication supabase_realtime add table public.focus_sessions;
alter publication supabase_realtime add table public.weekly_reviews;
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.time_entries;
alter publication supabase_realtime add table public.templates;

-- ============================================================================
-- DONE
-- ============================================================================
-- After running this, your database is fully provisioned for all milestones.
-- Continue with SETUP.md to configure your app and deploy.
