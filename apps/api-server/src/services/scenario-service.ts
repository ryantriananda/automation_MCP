import { db } from '../database/init';
import { v4 as uuidv4 } from 'uuid';
import { ParsedStep } from '@ai-test/shared';

export class ScenarioService {
  async create(name: string, description: string, steps: ParsedStep[]) {
    const scenarioId = uuidv4();
    
    db.prepare(`
      INSERT INTO test_scenarios (id, name, description)
      VALUES (?, ?, ?)
    `).run(scenarioId, name, description);

    const stepInsert = db.prepare(`
      INSERT INTO test_steps (id, scenario_id, step_order, action, selector, value, url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    steps.forEach((step, index) => {
      stepInsert.run(
        uuidv4(),
        scenarioId,
        index,
        step.action,
        step.selector || null,
        step.value || null,
        step.url || null
      );
    });

    return this.getById(scenarioId);
  }

  async getAll() {
    return db.prepare('SELECT * FROM test_scenarios ORDER BY created_at DESC').all();
  }

  async getById(id: string) {
    const scenario = db.prepare('SELECT * FROM test_scenarios WHERE id = ?').get(id);
    if (!scenario) throw new Error('Scenario not found');

    const steps = db.prepare('SELECT * FROM test_steps WHERE scenario_id = ? ORDER BY step_order').all(id);
    
    return { ...scenario, steps };
  }

  async delete(id: string) {
    db.prepare('DELETE FROM test_steps WHERE scenario_id = ?').run(id);
    db.prepare('DELETE FROM test_scenarios WHERE id = ?').run(id);
  }
}
