import { Request, Response } from 'express';
import { db } from '../database/init';

export class AnalyticsController {
  async getSummary(req: Request, res: Response) {
    try {
      const period = req.query.period as string || '7d';
      
      let days = 7;
      if (period === '30d') days = 30;
      else if (period === '90d') days = 90;
      
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const total = db.prepare(`
        SELECT COUNT(*) as count FROM test_executions 
        WHERE started_at >= ?
      `).get(startDate.toISOString()) as any;

      const passed = db.prepare(`
        SELECT COUNT(*) as count FROM test_executions 
        WHERE status = 'passed' AND started_at >= ?
      `).get(startDate.toISOString()) as any;

      const failed = db.prepare(`
        SELECT COUNT(*) as count FROM test_executions 
        WHERE status = 'failed' AND started_at >= ?
      `).get(startDate.toISOString()) as any;

      const avgDuration = db.prepare(`
        SELECT AVG(duration) as avg FROM test_executions 
        WHERE duration IS NOT NULL AND started_at >= ?
      `).get(startDate.toISOString()) as any;

      res.json({
        period,
        total: total.count,
        passed: passed.count,
        failed: failed.count,
        passRate: total.count > 0 ? ((passed.count / total.count) * 100).toFixed(2) : 0,
        avgDuration: Math.round(avgDuration.avg || 0),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getTrends(req: Request, res: Response) {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const trends = db.prepare(`
        SELECT 
          date(started_at) as date,
          COUNT(*) as runs,
          COUNT(*) filter (where status = 'passed') as passed,
          ROUND(
            COUNT(*) filter (where status = 'passed')::numeric / 
            NULLIF(COUNT(*), 0) * 100, 2
          ) as pass_rate,
          AVG(duration) as avg_duration
        FROM test_executions
        WHERE started_at >= ?
        GROUP BY date(started_at)
        ORDER BY date
      `).all(startDate.toISOString());

      res.json(trends);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getTopFailures(req: Request, res: Response) {
    try {
      const limit = parseInt(req.query.limit as string) || 10;

      const failures = db.prepare(`
        SELECT 
          e.scenario_id,
          s.name as scenario_name,
          COUNT(*) as failure_count,
          MAX(e.started_at) as last_failure,
          MAX(tr.error_message) as last_error
        FROM test_executions e
        JOIN test_results tr ON e.id = tr.execution_id
        JOIN test_scenarios s ON e.scenario_id = s.id
        WHERE e.status = 'failed'
        GROUP BY e.scenario_id, s.name
        ORDER BY failure_count DESC
        LIMIT ?
      `).all(limit);

      res.json(failures);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getFlakyTests(req: Request, res: Response) {
    try {
      const threshold = parseFloat(req.query.threshold as string) || 0.8;

      const flaky = db.prepare(`
        SELECT 
          e.scenario_id,
          s.name as scenario_name,
          COUNT(*) as total_runs,
          ROUND(
            COUNT(*) filter (where e.status = 'passed')::numeric / 
            NULLIF(COUNT(*), 0) * 100, 2
          ) as pass_rate,
          COUNT(*) filter (where e.status = 'failed') as failure_count
        FROM test_executions e
        JOIN test_scenarios s ON e.scenario_id = s.id
        GROUP BY e.scenario_id, s.name
        HAVING COUNT(*) > 3 AND 
          COUNT(*) filter (where e.status = 'passed')::numeric / NULLIF(COUNT(*), 0) < ?
        ORDER BY pass_rate ASC
        LIMIT 20
      `).all(threshold);

      res.json(flaky);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getPerformance(req: Request, res: Response) {
    try {
      const slowest = db.prepare(`
        SELECT 
          s.name as scenario_name,
          AVG(e.duration) as avg_duration
        FROM test_executions e
        JOIN test_scenarios s ON e.scenario_id = s.id
        WHERE e.status = 'passed' AND e.duration IS NOT NULL
        GROUP BY e.scenario_id, s.name
        ORDER BY avg_duration DESC
        LIMIT 10
      `).all();

      const byBrowser = db.prepare(`
        SELECT 
          e.environment as browser,
          AVG(e.duration) as avg_duration
        FROM test_executions e
        WHERE e.status = 'passed' AND e.duration IS NOT NULL
        GROUP BY e.environment
      `).all();

      res.json({
        slowest_scenarios: slowest,
        by_environment: byBrowser,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}