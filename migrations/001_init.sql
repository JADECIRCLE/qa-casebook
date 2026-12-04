create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text,
  google_id text unique,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id text primary key,
  name text not null,
  description text not null default '',
  created_by text not null references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists project_members (
  project_id text not null references projects(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists suites (
  id text primary key,
  project_id text not null references projects(id) on delete cascade,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists test_cases (
  id text primary key,
  project_id text not null references projects(id) on delete cascade,
  suite_id text references suites(id) on delete set null,
  title text not null,
  steps text not null default '',
  expected_result text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'ready')),
  created_by text not null references users(id),
  updated_by text not null references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists test_runs (
  id text primary key,
  project_id text not null references projects(id) on delete cascade,
  name text not null,
  description text not null default '',
  status text not null default 'open' check (status in ('open', 'closed')),
  created_by text not null references users(id),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists test_run_cases (
  id text primary key,
  run_id text not null references test_runs(id) on delete cascade,
  case_id text not null references test_cases(id) on delete cascade,
  unique (run_id, case_id)
);

create table if not exists execution_results (
  id text primary key,
  run_case_id text not null references test_run_cases(id) on delete cascade,
  result text not null check (result in ('pass', 'fail', 'blocked', 'skip')),
  notes text not null default '',
  recorded_by text not null references users(id),
  recorded_at timestamptz not null default now()
);

create table if not exists activity_log (
  id text primary key,
  project_id text references projects(id) on delete cascade,
  user_id text not null references users(id),
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_suites_project on suites(project_id);
create index if not exists idx_cases_project on test_cases(project_id);
create index if not exists idx_cases_suite on test_cases(suite_id);
create index if not exists idx_runs_project on test_runs(project_id);
create index if not exists idx_run_cases_run on test_run_cases(run_id);
create index if not exists idx_results_run_case on execution_results(run_case_id);
create index if not exists idx_activity_project on activity_log(project_id, created_at desc);
