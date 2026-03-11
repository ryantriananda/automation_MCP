-- ============================================
// PRODUCTION SCHEMA MIGRATION
// Adds: Test Suites, Versioning, Bug Reports, Analytics
-- ============================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
// TEST SUITES
-- ============================================

create table test_suites (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  description text,
  scenario_ids uuid[] default '{}',
  config jsonb default '{}',
  status text default 'active' check (status in ('active', 'inactive')),
  created_by uuid references auth.users(id),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create index idx_test_suites_created_at on test_suites(created_at desc);

-- ============================================
// TEST SCENARIO VERSIONING
-- ============================================

alter table test_scenarios add column if not exists version int default 1;
alter table test_scenarios add column if not exists status text default 'draft' check (status in ('draft', 'active', 'deprecated', 'archived'));
alter table test_scenarios add column if not exists tags text[] default '{}';
alter table test_scenarios add column if not exists category text default 'general';
alter table test_scenarios add column if not exists variables jsonb default '{}';
alter table test_scenarios add column if not exists config jsonb default '{}';
alter table test_scenarios add column if not exists ai_generated boolean default false;
alter table test_scenarios add column if not exists ai_model text;
alter table test_scenarios add column if not exists published_at timestamp with time zone;

create index idx_test_scenarios_version on test_scenarios(version);
create index idx_test_scenarios_status on test_scenarios(status);
create index idx_test_scenarios_tags on test_scenarios using gin(tags);

-- ============================================
// ENHANCED TEST STEPS
-- ============================================

alter table test_steps add column if not exists type text default 'click';
alter table test_steps add column if not exists selector_strategy text;
alter table test_steps add column if not exists timeout int default 5000;
alter table test_steps add column if not exists delay int default 100;
alter table test_steps add column if not exists retry jsonb;
alter table test_steps add column if not exists assertion jsonb;
alter table test_steps add column if not exists condition jsonb;
alter table test_steps add column if not exists loop jsonb;
alter table test_steps add column if not exists screenshot jsonb;
alter table test_steps add column if not exists description text;
alter table test_steps add column if not exists category text;
alter table test_steps add column if not exists priority text default 'medium';
alter table test_steps add column if not exists tags text[] default '{}';
alter table test_steps add column if not exists ai_suggestion text;
alter table test_steps add column if not exists self_healing jsonb;

-- ============================================
// EXECUTION QUEUE
-- ============================================

create table execution_queue (
  id uuid primary key default uuid_generate_v4(),
  type text not null check (type in ('execution', 'ai_task', 'cleanup')),
  data jsonb default '{}',
  options jsonb default '{}',
  status text default 'waiting' check (status in ('waiting', 'active', 'completed', 'failed', 'delayed')),
  progress int default 0,
  priority int default 10,
  created_at timestamp with time zone default now(),
  started_at timestamp with time zone,
  finished_at timestamp with time zone,
  worker_id text
);

create index idx_execution_queue_status on execution_queue(status);
create index idx_execution_queue_priority on execution_queue(priority desc);
create index idx_execution_queue_created_at on execution_queue(created_at desc);

-- ============================================
// ENHANCED EXECUTIONS
-- ============================================

alter table test_executions add column if not exists suite_id uuid references test_suites(id);
alter table test_executions add column if not exists trigger text default 'manual' check (trigger in ('manual', 'api', 'schedule', 'webhook', 'ci_cd', 'ai'));
alter table test_executions add column if not exists queued_at timestamp with time zone default now();
alter table test_executions add column if not exists config jsonb default '{}';
alter table test_executions add column if not exists stats jsonb default '{}';
alter table test_executions add column if not exists worker_id text;
alter table test_executions add column if not exists metadata jsonb default '{}';

create index idx_test_executions_suite on test_executions(suite_id);
create index idx_test_executions_trigger on test_executions(trigger);
create index idx_test_executions_queued_at on test_executions(queued_at desc);

-- ============================================
// ENHANCED RESULTS
-- ============================================

alter table test_results add column if not exists attempt int default 1;
alter table test_results add column if not exists max_attempts int default 1;
alter table test_results add column if not exists video_url text;
alter table test_results add column if not exists trace_url text;
alter table test_results add column if not exists console_logs text[];
alter table test_results add column if not exists network_logs text[];
alter table test_results add column if not exists ai_analysis jsonb;

create index idx_test_results_attempt on test_results(attempt);

-- ============================================
// BUG REPORTS
-- ============================================

create table bug_reports (
  id uuid primary key default uuid_generate_v4(),
  execution_id uuid references test_executions(id),
  result_id uuid references test_results(id),
  title text not null,
  description text,
  severity text check (severity in ('critical', 'high', 'medium', 'low')),
  type text check (type in ('functional', 'ui', 'performance', 'security', 'other')),
  steps_to_reproduce text[],
  expected text,
  actual text,
  screenshot_url text,
  video_url text,
  trace_url text,
  logs text[],
  ai_analysis jsonb,
  github_issue jsonb,
  status text default 'open' check (status in ('open', 'in_progress', 'resolved', 'wont_fix')),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  resolved_at timestamp with time zone
);

create index idx_bug_reports_status on bug_reports(status);
create index idx_bug_reports_severity on bug_reports(severity);
create index idx_bug_reports_created_at on bug_reports(created_at desc);

-- ============================================
// ANALYTICS
-- ============================================

create table analytics_daily (
  id uuid primary key default uuid_generate_v4(),
  date date not null unique,
  summary jsonb default '{}',
  trends jsonb default '[]',
  top_failures jsonb default '[]',
  flaky_tests jsonb default '[]',
  performance jsonb default '{}',
  created_at timestamp with time zone default now()
);

-- ============================================
// API KEYS & SECURITY
-- ============================================

create table api_keys (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id),
  name text not null,
  key text not null unique,
  permissions text[] default '{}',
  last_used timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

create index idx_api_keys_key on api_keys(key);
create index idx_api_keys_user on api_keys(user_id);

-- ============================================
// FUNCTIONS
-- ============================================

-- Update timestamp function
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Trigger for test_scenarios
create trigger test_scenarios_updated_at
  before update on test_scenarios
  for each row execute function update_updated_at();

-- Trigger for test_suites
create trigger test_suites_updated_at
  before update on test_suites
  for each row execute function update_updated_at();

-- Trigger for bug_reports
create trigger bug_reports_updated_at
  before update on bug_reports
  for each row execute function update_updated_at();

-- Function to calculate execution stats
create or replace function calculate_execution_stats(execution_id uuid)
returns jsonb as $$
declare
  total_count int;
  passed_count int;
  failed_count int;
  skipped_count int;
  total_duration bigint;
begin
  select count(*),
         count(*) filter (where status = 'passed'),
         count(*) filter (where status = 'failed'),
         count(*) filter (where status = 'skipped'),
         coalesce(sum(finished_at - started_at), 0)::bigint
  into total_count, passed_count, failed_count, skipped_count, total_duration
  from test_results
  where execution_id = calculate_execution_stats.execution_id;

  return jsonb_build_object(
    'total', total_count,
    'passed', passed_count,
    'failed', failed_count,
    'skipped', skipped_count,
    'duration', total_duration
  );
end;
$$ language plpgsql;

-- ============================================
// VIEWS
-- ============================================

-- View: Latest test results
create view latest_results as
select distinct on (execution_id) *
from test_results
order by execution_id, created_at desc;

-- View: Failed tests summary
create view failed_tests_summary as
select 
  e.scenario_id,
  s.name as scenario_name,
  count(*) as failure_count,
  max(e.started_at) as last_failure,
  array_agg(distinct tr.error_message) as error_messages
from test_executions e
join test_results tr on e.id = tr.execution_id
join test_scenarios s on e.scenario_id = s.id
where e.status = 'failed'
group by e.scenario_id, s.name
order by failure_count desc;

-- View: Test pass rate by day
create view daily_pass_rate as
select 
  date(e.started_at) as date,
  count(*) as total,
  count(*) filter (where e.status = 'passed') as passed,
  round(
    count(*) filter (where e.status = 'passed')::numeric / 
    nullif(count(*), 0) * 100, 2
  ) as pass_rate
from test_executions e
group by date(e.started_at)
order by date desc;