import { db } from '../database/init';

export class ReportService {
  async getSummary() {
    const total = db.prepare('SELECT COUNT(*) as count FROM test_executions').get() as any;
    const passed = db.prepare("SELECT COUNT(*) as count FROM test_executions WHERE status = 'passed'").get() as any;
    const failed = db.prepare("SELECT COUNT(*) as count FROM test_executions WHERE status = 'failed'").get() as any;
    
    const recentFailures = db.prepare(`
      SELECT e.*, s.name as scenario_name
      FROM test_executions e
      JOIN test_scenarios s ON e.scenario_id = s.id
      WHERE e.status = 'failed'
      ORDER BY e.started_at DESC
      LIMIT 10
    `).all();

    return {
      total: total.count,
      passed: passed.count,
      failed: failed.count,
      successRate: total.count > 0 ? (passed.count / total.count * 100).toFixed(2) : 0,
      recentFailures,
    };
  }

  async getExecutionReport(executionId: string) {
    const execution = db.prepare('SELECT * FROM test_executions WHERE id = ?').get(executionId);
    if (!execution) throw new Error('Execution not found');

    const results = db.prepare('SELECT * FROM test_results WHERE execution_id = ?').all(executionId);
    const scenario = db.prepare('SELECT * FROM test_scenarios WHERE id = ?').get((execution as any).scenario_id);

    return { execution, results, scenario };
  }
}
