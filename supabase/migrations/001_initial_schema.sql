-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Test Scenarios Table
create table test_scenarios (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  description text,
  created_by uuid references auth.users(id),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Test Steps Table
create table test_steps (
  id uuid primary key default uuid_generate_v4(),
  scenario_id uuid references test_scenarios(id) on delete cascade,
  step_order int not null,
  action text not null,
  selector text,
  value text,
  url text,
  expected text,
  created_at timestamp with time zone default now()
);

-- Test Executions Table
create table test_executions (
  id uuid primary key default uuid_generate_v4(),
  scenario_id uuid references test_scenarios(id),
  status text not null check (status in ('pending', 'running', 'passed', 'failed')),
  started_at timestamp with time zone not null,
  finished_at timestamp with time zone,
  duration int,
  environment text,
  triggered_by text,
  created_at timestamp with time zone default now()
);

-- Test Results Table
create table test_results (
  id uuid primary key default uuid_generate_v4(),
  execution_id uuid references test_executions(id) on delete cascade,
  step_id uuid references test_steps(id),
  status text not null check (status in ('passed', 'failed', 'skipped')),
  error_message text,
  screenshot_url text,
  video_url text,
  logs text,
  created_at timestamp with time zone default now()
);

-- Indexes for performance
create index idx_test_steps_scenario on test_steps(scenario_id);
create index idx_test_executions_scenario on test_executions(scenario_id);
create index idx_test_results_execution on test_results(execution_id);
create index idx_test_executions_status on test_executions(status);
create index idx_test_executions_created on test_executions(created_at desc);

-- Row Level Security
alter table test_scenarios enable row level security;
alter table test_steps enable row level security;
alter table test_executions enable row level security;
alter table test_results enable row level security;

-- Policies (allow all for now, customize based on your needs)
create policy "Allow all operations on test_scenarios" on test_scenarios for all using (true);
create policy "Allow all operations on test_steps" on test_steps for all using (true);
create policy "Allow all operations on test_executions" on test_executions for all using (true);
create policy "Allow all operations on test_results" on test_results for all using (true);
