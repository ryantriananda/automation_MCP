import Database from 'better-sqlite3';
import * as path from 'path';

const db = new Database(path.join(__dirname, '../../test-automation.db'));

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS test_scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS test_steps (
      id TEXT PRIMARY KEY,
      scenario_id TEXT NOT NULL,
      step_order INTEGER NOT NULL,
      action TEXT NOT NULL,
      selector TEXT,
      value TEXT,
      expected TEXT,
      url TEXT,
      FOREIGN KEY (scenario_id) REFERENCES test_scenarios(id)
    );

    CREATE TABLE IF NOT EXISTS test_executions (
      id TEXT PRIMARY KEY,
      scenario_id TEXT NOT NULL,
      status TEXT NOT NULL,
      started_at DATETIME NOT NULL,
      finished_at DATETIME,
      duration INTEGER,
      environment TEXT,
      triggered_by TEXT,
      FOREIGN KEY (scenario_id) REFERENCES test_scenarios(id)
    );

    CREATE TABLE IF NOT EXISTS test_results (
      id TEXT PRIMARY KEY,
      execution_id TEXT NOT NULL,
      step_id TEXT NOT NULL,
      status TEXT NOT NULL,
      error_message TEXT,
      screenshot_url TEXT,
      video_url TEXT,
      logs TEXT,
      FOREIGN KEY (execution_id) REFERENCES test_executions(id)
    );
  `);

  console.log('Database initialized');
}

export { db };
