import { Queue, QueueEvents } from 'bullmq';
import { env } from '@config/env';
import { getRedisClient } from '@config/redis';
import { logger } from '@utils/logger';
import { TaskJobPayload } from '@/types';

export class TaskQueueService {
  private queue: Queue<TaskJobPayload> | null = null;
  private queueEvents: QueueEvents | null = null;

  getQueue(): Queue<TaskJobPayload> {
    if (!this.queue) {
      this.queue = new Queue<TaskJobPayload>(env.TASK_QUEUE_NAME, {
        connection: getRedisClient().duplicate(),
        defaultJobOptions: {
          attempts: env.TASK_JOB_ATTEMPTS,
          backoff: {
            type: 'exponential',
            delay: env.TASK_JOB_BACKOFF_MS,
          },
          removeOnComplete: {
            count: 1000,
            age: 24 * 3600,
          },
          removeOnFail: {
            count: 5000,
          },
        },
      });

      this.queue.on('error', (err) => {
        logger.error({ err }, 'Task queue error');
      });

      logger.info({ queue: env.TASK_QUEUE_NAME }, 'Task queue initialized');
    }
    return this.queue;
  }

  getQueueEvents(): QueueEvents {
    if (!this.queueEvents) {
      this.queueEvents = new QueueEvents(env.TASK_QUEUE_NAME, {
        connection: getRedisClient().duplicate(),
      });

      this.queueEvents.on('error', (err) => {
        logger.error({ err }, 'Queue events error');
      });

      this.queueEvents.on('completed', ({ jobId }) => {
        logger.info({ jobId }, 'Queue job completed');
      });

      this.queueEvents.on('failed', ({ jobId, failedReason }) => {
        logger.warn({ jobId, failedReason }, 'Queue job failed');
      });
    }
    return this.queueEvents;
  }

  async enqueue(payload: TaskJobPayload): Promise<string> {
    const queue = this.getQueue();
    const job = await queue.add('process-task', payload, {
      jobId: `${payload.taskId}-${Date.now()}`,
    });

    logger.info(
      { jobId: job.id, taskId: payload.taskId, operation: payload.operation },
      'Job enqueued',
    );

    return job.id ?? payload.taskId;
  }

  async close(): Promise<void> {
    if (this.queueEvents) {
      await this.queueEvents.close();
      this.queueEvents = null;
    }
    if (this.queue) {
      await this.queue.close();
      this.queue = null;
    }
    logger.info('Task queue closed');
  }
}

export const taskQueueService = new TaskQueueService();
