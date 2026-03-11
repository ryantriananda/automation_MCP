import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import { QueueJob, QueueStats } from '@ai-test/shared';

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');

const connection = new IORedis({
  host: REDIS_HOST,
  port: REDIS_PORT,
  maxRetriesPerRequest: null,
});

export class QueueManager {
  private executionQueue: Queue;
  private aiTaskQueue: Queue;
  private cleanupQueue: Queue;
  private workers: Worker[] = [];

  constructor() {
    this.executionQueue = new Queue('test-executions', { connection });
    this.aiTaskQueue = new Queue('ai-tasks', { connection });
    this.cleanupQueue = new Queue('cleanup', { connection });
  }

  // ============================================
  // JOB MANAGEMENT
  // ============================================

  async enqueueExecution(
    scenarioId: string,
    options: {
      priority?: number;
      delay?: number;
      attempts?: number;
      timeout?: number;
      config?: any;
    } = {}
  ): Promise<string> {
    const jobId = uuidv4();

    await this.executionQueue.add(
      'execute-scenario',
      {
        execution_id: jobId,
        scenario_id: scenarioId,
        config: options.config || {},
      },
      {
        jobId,
        priority: options.priority || 10,
        delay: options.delay || 0,
        attempts: options.attempts || 3,
        backoff: { type: 'exponential', delay: 1000 },
        timeout: options.timeout || 300000,
        removeOnComplete: 100,
        removeOnFail: 50,
      }
    );

    return jobId;
  }

  async enqueueSuiteExecution(
    suiteId: string,
    options: {
      parallel?: boolean;
      workers?: number;
      priority?: number;
    } = {}
  ): Promise<string[]> {
    const executionIds: string[] = [];
    const jobId = uuidv4();

    // Add suite job
    await this.executionQueue.add(
      'execute-suite',
      {
        suite_job_id: jobId,
        suite_id: suiteId,
        parallel: options.parallel || false,
        workers: options.workers || 1,
      },
      {
        jobId,
        priority: options.priority || 5,
        attempts: 1,
        timeout: 600000,
      }
    );

    return executionIds;
  }

  async enqueueAITask(
    type: 'generate' | 'debug' | 'repair' | 'explore' | 'bug-report',
    data: any,
    options: { priority?: number; timeout?: number } = {}
  ): Promise<string> {
    const jobId = uuidv4();

    await this.aiTaskQueue.add(
      `ai-${type}`,
      { task_id: jobId, type, data },
      {
        jobId,
        priority: options.priority || 20,
        attempts: 2,
        timeout: options.timeout || 120000,
      }
    );

    return jobId;
  }

  async enqueueCleanup(
    type: 'screenshots' | 'videos' | 'traces' | 'old_executions',
    options: { olderThan?: number } = {}
  ): Promise<string> {
    const jobId = uuidv4();

    await this.cleanupQueue.add(
      `cleanup-${type}`,
      { job_id: jobId, type, ...options },
      {
        jobId,
        priority: 100,
        attempts: 1,
      }
    );

    return jobId;
  }

  // ============================================
  // JOB CONTROL
  // ============================================

  async getJob(jobId: string): Promise<Job | undefined> {
    return (
      (await this.executionQueue.getJob(jobId)) ||
      (await this.aiTaskQueue.getJob(jobId)) ||
      (await this.cleanupQueue.getJob(jobId))
    );
  }

  async cancelJob(jobId: string): Promise<boolean> {
    const job = await this.getJob(jobId);
    if (job) {
      await job.remove();
      return true;
    }
    return false;
  }

  async pauseQueue(queue: 'execution' | 'ai' | 'cleanup' = 'execution'): Promise<void> {
    const q = this.getQueue(queue);
    await q.pause();
  }

  async resumeQueue(queue: 'execution' | 'ai' | 'cleanup' = 'execution'): Promise<void> {
    const q = this.getQueue(queue);
    await q.resume();
  }

  async cleanQueue(
    queue: 'execution' | 'ai' | 'cleanup',
    grace: number = 0,
    status: 'completed' | 'failed' = 'completed'
  ): Promise<void> {
    const q = this.getQueue(queue);
    await q.clean(grace, 1000, status);
  }

  // ============================================
  // STATS & MONITORING
  // ============================================

  async getStats(): Promise<{
    execution: QueueStats;
    ai: QueueStats;
    cleanup: QueueStats;
  }> {
    const [execution, ai, cleanup] = await Promise.all([
      this.getQueueStats(this.executionQueue),
      this.getQueueStats(this.aiTaskQueue),
      this.getQueueStats(this.cleanupQueue),
    ]);

    return { execution, ai, cleanup };
  }

  private async getQueueStats(queue: Queue): Promise<QueueStats> {
    const counts = await queue.getJobCounts();
    return {
      waiting: counts.wait,
      active: counts.active,
      completed: counts.completed,
      failed: counts.failed,
      delayed: counts.delayed,
    };
  }

  private getQueue(type: 'execution' | 'ai' | 'cleanup'): Queue {
    switch (type) {
      case 'execution':
        return this.executionQueue;
      case 'ai':
        return this.aiTaskQueue;
      case 'cleanup':
        return this.cleanupQueue;
    }
  }

  // ============================================
  // WORKER REGISTRATION
  // ============================================

  registerWorker(
    type: 'execution' | 'ai' | 'cleanup',
    processor: (job: Job) => Promise<any>
  ): void {
    const queue = this.getQueue(type);
    const worker = new Worker(queue.name, processor, { connection });
    this.workers.push(worker);
    console.log(`Worker registered for ${type} queue`);
  }

  async shutdown(): Promise<void> {
    await Promise.all(this.workers.map(w => w.close()));
    await Promise.all([
      this.executionQueue.close(),
      this.aiTaskQueue.close(),
      this.cleanupQueue.close(),
    ]);
    console.log('Queue manager shutdown complete');
  }
}

// Singleton instance
let queueManager: QueueManager | null = null;

export function getQueueManager(): QueueManager {
  if (!queueManager) {
    queueManager = new QueueManager();
  }
  return queueManager;
}

export { connection };