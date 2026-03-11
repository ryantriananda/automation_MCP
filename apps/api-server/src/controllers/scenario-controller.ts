import { Request, Response } from 'express';
import { ScenarioService } from '../services/scenario-service';
import { ScenarioParser } from '@ai-test/ai-agent';

export class ScenarioController {
  private service = new ScenarioService();
  private parser = new ScenarioParser();

  create = async (req: Request, res: Response) => {
    try {
      const { name, description, naturalLanguage } = req.body;
      
      const parsed = this.parser.parseNaturalLanguage(naturalLanguage);
      const scenario = await this.service.create(name, description, parsed.steps);
      
      res.json(scenario);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  getAll = async (req: Request, res: Response) => {
    try {
      const scenarios = await this.service.getAll();
      res.json(scenarios);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const scenario = await this.service.getById(req.params.id);
      res.json(scenario);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      await this.service.delete(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };
}
