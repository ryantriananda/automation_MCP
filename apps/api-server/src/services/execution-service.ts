import { db } from '../database/init';
import { TestRunner } from '@ai-test/execution-engine';
import { ScenarioService } from './scenario-service';

export class ExecutionService {
  private scenarioService = new ScenarioService();
  private runner = new TestRunner();

  async runTest(scenarioId: string, baseUrl: string = 'http://localhost:3000') {
    const scenario = await this.scenarioService.getById(scenarioId);
    
    const parsedScenario = {
      test_name: scenario.name,
      steps: scenario.steps,
    };

    const { execution, results } = await this.runner.runTest(parsedScenario, baseUrl);

    // Save execution
    db.prepare(`
      INSERT INTO test_executions (id, scenario_id, status, started_at, finished_at, duration, environment, triggered_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      execution.id,
      scenarioId,
      execution.status,
      execution.started_at.toISOString(),
      execution.finished_at?.toISOString(),
      execution.duration,
      execution.environment,
      execution.triggered_by
    );

    // Save results
    const resultInsert = db.prepare(`
      INSERT INTO test_results (id, execution_id, step_id, status, error_message, screenshot_url, logs)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    results.forEach(result => {
      resultInsert.run(
        result.id,
        result.execution_id,
        result.step_id,
        result.status,
        result.error_message || null,
        result.screenshot_url || null,
        result.logs || null
      );
    });

    return { execution, results };
  }

  async getAll() {
    return db.prepare('SELECT * FROM test_executions ORDER BY started_at DESC').all();
  }

  async getById(id: string) {
    const execution = db.prepare('SELECT * FROM test_executions WHERE id = ?').get(id);
    if (!execution) throw new Error('Execution not found');

    const results = db.prepare('SELECT * FROM test_results WHERE execution_id = ?').all(id);
    
    return { ...execution, results };
  }
}
