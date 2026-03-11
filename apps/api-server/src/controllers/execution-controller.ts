import { Request, Response } from 'express';
import { ExecutionService } from '../services/execution-service';

export class ExecutionController {
  private service = new ExecutionService();

  runTest = async (req: Request, res: Response) => {
    try {
      const { scenarioId, baseUrl } = req.body;
      const result = await this.service.runTest(scenarioId, baseUrl);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  getAll = async (req: Request, res: Response) => {
    try {
      const executions = await this.service.getAll();
      res.json(executions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const execution = await this.service.getById(req.params.id);
      res.json(execution);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  };
}
