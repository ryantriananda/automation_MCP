import { Request, Response } from 'express';
import { getQueueManager } from '../../../services/queue-worker/src/queue-manager';

export class QueueController {
  async getStats(req: Request, res: Response) {
    try {
      const queueManager = getQueueManager();
      const stats = await queueManager.getStats();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getJob(req: Request, res: Response) {
    try {
      const queueManager = getQueueManager();
      const job = await queueManager.getJob(req.params.id);
      
      if (!job) {
        return res.status(404).json({ error: 'Job not found' });
      }

      res.json({
        id: job.id,
        name: job.name,
        data: job.data,
        progress: job.progress(),
        attemptsMade: job.attemptsMade,
        processedOn: job.processedOn,
        finishedOn: job.finishedOn,
        failedReason: job.failedReason,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async cancel(req: Request, res: Response) {
    try {
      const queueManager = getQueueManager();
      const cancelled = await queueManager.cancelJob(req.params.id);
      
      if (!cancelled) {
        return res.status(404).json({ error: 'Job not found or already completed' });
      }

      res.json({ success: true, message: 'Job cancelled' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async cleanup(req: Request, res: Response) {
    try {
      const { type, olderThan, status } = req.body;
      const queueManager = getQueueManager();
      
      await queueManager.enqueueCleanup(type, { olderThan });
      
      res.json({ success: true, message: 'Cleanup job queued' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}