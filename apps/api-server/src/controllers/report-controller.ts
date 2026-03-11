import { Request, Response } from 'express';
import { ReportService } from '../services/report-service';

export class ReportController {
  private service = new ReportService();

  getSummary = async (req: Request, res: Response) => {
    try {
      const summary = await this.service.getSummary();
      res.json(summary);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  getExecutionReport = async (req: Request, res: Response) => {
    try {
      const report = await this.service.getExecutionReport(req.params.id);
      res.json(report);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  };
}
