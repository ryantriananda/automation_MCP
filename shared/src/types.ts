// ============================================
// ENHANCED STEP ENGINE TYPES
// ============================================

export type StepType = 
  | 'navigate'
  | 'click'
  | 'double_click'
  | 'right_click'
  | 'type'
  | 'fill'
  | 'upload'
  | 'select_option'
  | 'hover'
  | 'scroll'
  | 'press_key'
  | 'wait'
  | 'wait_for_selector'
  | 'wait_for_timeout'
  | 'screenshot'
  | 'assert_visible'
  | 'assert_text'
  | 'assert_url'
  | 'assert_count'
  | 'assert_attribute'
  | 'assert_title'
  | 'assert_cookies'
  | 'assert_local_storage'
  | 'api_request'
  | 'loop'
  | 'conditional';

export type AssertionOperator = 
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'matches'
  | 'greater_than'
  | 'less_than'
  | 'exists'
  | 'not_exists';

export type WaitStrategy = 
  | 'dom_ready'
  | 'network_idle'
  | 'load'
  | 'commit'
  | 'selector_visible'
  | 'selector_hidden'
  | 'selector_enabled'
  | 'timeout';

export interface StepRetry {
  maxAttempts: number;
  delay: number;
  backoff: number; // multiplier for delay
  timeout: number;
  strategies: WaitStrategy[];
}

export interface StepCondition {
  if: {
    selector: string;
    operator: AssertionOperator;
    value: string | number | boolean;
  };
  then: Step[];
  else?: Step[];
}

export interface StepLoop {
  type: 'for' | 'while' | 'foreach';
  iterator?: string;
  over?: string[];
  times?: number;
  until?: {
    selector: string;
    operator: AssertionOperator;
    value: string | number | boolean;
  };
  steps: Step[];
}

export interface StepAssertion {
  type: StepType;
  selector?: string;
  operator: AssertionOperator;
  value: string | number | boolean | null;
  timeout: number;
  message?: string;
}

export interface Step {
  id: string;
  order: number;
  name: string;
  type: StepType;
  
  // Selector
  selector?: string;
  selectorStrategy?: 'id' | 'name' | 'class' | 'xpath' | 'css' | 'text' | 'aria' | 'testid';
  
  // Value
  value?: string | number | boolean | Record<string, any>;
  
  // Navigation
  url?: string;
  urlPattern?: string;
  
  // Options
  timeout: number;
  delay: number;
  
  // Retry
  retry?: StepRetry;
  
  // Assertions
  assertion?: StepAssertion;
  
  // Conditions & Loops
  condition?: StepCondition;
  loop?: StepLoop;
  
  // Screenshot
  screenshot?: {
    enabled: boolean;
    path?: string;
    fullPage: boolean;
  };
  
  // Metadata
  description?: string;
  category?: string;
  priority?: 'critical' | 'high' | 'medium' | 'low';
  tags?: string[];
  
  // AI
  aiSuggestion?: string;
  selfHealing?: {
    enabled: boolean;
    alternatives: string[];
  };
}

// ============================================
// TEST SCENARIO TYPES (with Versioning)
// ============================================

export interface TestScenario {
  id: string;
  name: string;
  description: string;
  version: number;
  status: 'draft' | 'active' | 'deprecated' | 'archived';
  
  // Steps
  steps: Step[];
  
  // Metadata
  created_by: string;
  created_at: Date;
  updated_at: Date;
  published_at?: Date;
  
  // Tags & Categories
  tags: string[];
  category: string;
  
  // Test Data
  variables: Record<string, string>;
  
  // Configuration
  config: TestConfig;
  
  // AI
  aiGenerated: boolean;
  aiModel?: string;
}

export interface TestConfig {
  browser: 'chromium' | 'firefox' | 'webkit';
  headless: boolean;
  viewport: { width: number; height: number };
  baseUrl: string;
  timeout: number;
  retries: number;
  parallel: boolean;
  workers: number;
  
  // Network
  ignoreHTTPSErrors: boolean;
  bypassCSP: boolean;
  
  // Storage
  cookies?: Record<string, string>[];
  localStorage?: Record<string, string>[];
  
  // Environment
  environment: 'local' | 'staging' | 'production';
  
  // Visual
  recordVideo: boolean;
  recordTrace: boolean;
  screenshot: 'off' | 'on' | 'only-on-failure';
}

// ============================================
// TEST SUITE TYPES
// ============================================

export interface TestSuite {
  id: string;
  name: string;
  description: string;
  
  // Scenarios
  scenario_ids: string[];
  
  // Configuration
  config: SuiteConfig;
  
  // Metadata
  created_by: string;
  created_at: Date;
  updated_at: Date;
  
  // Status
  status: 'active' | 'inactive';
}

export interface SuiteConfig {
  parallel: boolean;
  workers: number;
  timeout: number;
  retry: boolean;
  continueOnFailure: boolean;
  
  // Scheduling
  schedule?: {
    enabled: boolean;
    cron?: string;
    interval?: number;
  };
  
  // Triggers
  triggers: {
    onPush: boolean;
    onPullRequest: boolean;
    onSchedule: boolean;
    manual: boolean;
  };
}

// ============================================
// EXECUTION TYPES (with Queue)
// ============================================

export type ExecutionStatus = 
  | 'queued'
  | 'pending'
  | 'running'
  | 'passed'
  | 'failed'
  | 'cancelled'
  | 'timeout'
  | 'skipped';

export type ExecutionTrigger = 
  | 'manual'
  | 'api'
  | 'schedule'
  | 'webhook'
  | 'ci_cd'
  | 'ai';

export interface Execution {
  id: string;
  
  // References
  scenario_id?: string;
  suite_id?: string;
  
  // Status
  status: ExecutionStatus;
  trigger: ExecutionTrigger;
  
  // Timing
  queued_at: Date;
  started_at?: Date;
  finished_at?: Date;
  duration?: number;
  
  // Configuration
  config: TestConfig;
  
  // Results
  results: ExecutionResult[];
  
  // Statistics
  stats: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    flaky: number;
  };
  
  // Error
  error?: string;
  
  // Worker
  worker_id?: string;
  
  // Metadata
  environment: string;
  metadata?: Record<string, any>;
}

export interface ExecutionResult {
  id: string;
  execution_id: string;
  step_id: string;
  step_order: number;
  
  status: 'passed' | 'failed' | 'skipped' | 'pending';
  
  // Timing
  started_at: Date;
  finished_at: Date;
  duration: number;
  
  // Error
  error?: string;
  error_type?: string;
  stack_trace?: string;
  
  // Screenshots & Videos
  screenshot_url?: string;
  video_url?: string;
  trace_url?: string;
  
  // Logs
  console_logs?: string[];
  network_logs?: string[];
  
  // AI Analysis
  ai_analysis?: {
    root_cause: string;
    suggested_fix: string;
    alternative_selectors: string[];
    is_flaky: boolean;
  };
  
  // Retry
  attempt: number;
  max_attempts: number;
}

// ============================================
// QUEUE TYPES (Redis/BullMQ)
// ============================================

export interface QueueJob {
  id: string;
  type: 'execution' | 'ai_task' | 'cleanup' | 'report';
  
  // Data
  data: {
    execution_id?: string;
    scenario_id?: string;
    suite_id?: string;
    priority?: number;
  };
  
  // Options
  options: {
    priority: number;
    delay: number;
    attempts: number;
    backoff: number;
    timeout: number;
  };
  
  // Status
  status: 'waiting' | 'active' | 'completed' | 'failed' | 'delayed';
  
  // Progress
  progress: number;
  
  // Metadata
  created_at: Date;
  started_at?: Date;
  finished_at?: Date;
  
  // Worker
  worker_id?: string;
}

export interface QueueStats {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

// ============================================
// BUG REPORT TYPES
// ============================================

export interface BugReport {
  id: string;
  
  // References
  execution_id: string;
  result_id: string;
  
  // Details
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  type: 'functional' | 'ui' | 'performance' | 'security' | 'other';
  
  // Steps
  steps_to_reproduce: string[];
  expected: string;
  actual: string;
  
  // Evidence
  screenshot_url?: string;
  video_url?: string;
  trace_url?: string;
  logs: string[];
  
  // AI Analysis
  ai_analysis?: {
    root_cause: string;
    suggested_fix: string;
    affected_components: string[];
    priority_score: number;
  };
  
  // GitHub Integration
  github_issue?: {
    number: number;
    url: string;
    state: 'open' | 'closed';
  };
  
  // Status
  status: 'open' | 'in_progress' | 'resolved' | 'wont_fix';
  
  // Metadata
  created_at: Date;
  updated_at: Date;
  resolved_at?: Date;
}

// ============================================
// USER & SECURITY TYPES
// ============================================

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  permissions: Permission[];
  
  // Metadata
  created_at: Date;
  last_login?: Date;
  
  // API Key
  api_keys?: ApiKey[];
}

export type UserRole = 'admin' | 'manager' | 'qa' | 'developer' | 'viewer';

export type Permission = 
  | 'scenario:create'
  | 'scenario:read'
  | 'scenario:update'
  | 'scenario:delete'
  | 'execution:run'
  | 'execution:read'
  | 'execution:cancel'
  | 'suite:create'
  | 'suite:manage'
  | 'bug:manage'
  | 'user:manage'
  | 'settings:manage';

export interface ApiKey {
  id: string;
  name: string;
  key: string;
  permissions: Permission[];
  last_used?: Date;
  expires_at?: Date;
  created_at: Date;
}

// ============================================
// ANALYTICS TYPES
// ============================================

export interface TestAnalytics {
  period: {
    start: Date;
    end: Date;
  };
  
  // Summary
  summary: {
    total_runs: number;
    total_scenarios: number;
    total_suites: number;
    pass_rate: number;
    avg_duration: number;
    flaky_rate: number;
  };
  
  // Trends
  trends: {
    date: string;
    pass_rate: number;
    duration: number;
    runs: number;
  }[];
  
  // Top Issues
  top_failures: {
    scenario_id: string;
    scenario_name: string;
    failure_count: number;
    last_failure: Date;
  }[];
  
  // Flaky Tests
  flaky_tests: {
    scenario_id: string;
    scenario_name: string;
    pass_rate: number;
    failure_count: number;
  }[];
  
  // Performance
  performance: {
    slowest_scenarios: { name: string; duration: number }[];
    avg_by_browser: Record<string, number>;
    avg_by_environment: Record<string, number>;
  };
}