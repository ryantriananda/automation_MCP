import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/init';
import { getQueueManager } from '../../../services/queue-worker/src/queue-manager';

export class SuiteController {
  async create(req: Request, res: Response) {
    try {
      const { name, description, scenario_ids, config } = req.body;
      const suiteId = uuidv4();

      db.prepare(`
        INSERT INTO test_suites (id, name, description, scenario_ids, config, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(suiteId, name, description, JSON.stringify(scenario_ids || []), JSON.stringify(config || {}), 'system');

      const suite = db.prepare('SELECT * FROM test_suites WHERE id = ?').get(suiteId);
      res.json(suite);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getAll(req: Request, res: Response) {
    try {
      const suites = db.prepare('SELECT * FROM test_suites ORDER BY created_at DESC').all();
      res.json(suites);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const suite = db.prepare('SELECT * FROM test_suites WHERE id = ?').get(req.params.id);
      if (!suite) {
        return res.status(404).json({ error: 'Suite not found' });
      }
      res.json(suite);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const { name, description, scenario_ids, config, status } = req.body;

      db.prepare(`
        UPDATE test_suites 
        SET name = ?, description = ?, scenario_ids = ?, config = ?, status = ?, updated_at = now()
        WHERE id = ?
      `).run(
        name, 
        description, 
        JSON.stringify(scenario_ids || []), 
        JSON.stringify(config || {}), 
        status,
        req.params.id
      );

      const suite = db.prepare('SELECT * FROM test_suites WHERE id = ?').get(req.params.id);
      res.json(suite);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      db.prepare('DELETE FROM test_suites WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async run(req: Request, res: Response) {
    try {
      const { parallel, workers } = req.body;
      const queueManager = getQueueManager();
      
      const executionId = await queueManager.enqueueSuiteExecution(req.params.id, {
        parallel: parallel || false,
        workers: workers || 1,
      });

      res.json({ 
        success: true, 
        message: 'Suite execution queued',
        execution_id: executionId 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}