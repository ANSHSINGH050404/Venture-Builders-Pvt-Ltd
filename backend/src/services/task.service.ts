import { taskRepository } from '@repositories/task.repository';
import { taskQueueService } from '@queues/task.queue';
import { ApiError } from '@utils/ApiError';
import { logger } from '@utils/logger';
import { PaginatedResult, PaginationQuery, TaskJobPayload, TaskStatus } from '@/types';
import { CreateTaskInput } from '@validators/task.validator';
import { ITask } from '@models/Task';

export class TaskService {
  async createTask(userId: string, input: CreateTaskInput): Promise<ITask> {
    const task = await taskRepository.create({
      title: input.title,
      inputText: input.inputText,
      operation: input.operation,
      user: userId,
    });

    const jobPayload: TaskJobPayload = {
      taskId: task._id.toString(),
      userId,
      inputText: task.inputText,
      operation: task.operation,
    };

    await taskQueueService.enqueue(jobPayload);

    await taskRepository.appendLog(
      task._id.toString(),
      `[${new Date().toISOString()}] Job enqueued to BullMQ`,
    );

    const updated = await taskRepository.findById(task._id.toString());

    logger.info(
      { taskId: task._id.toString(), userId, operation: task.operation },
      'Task created and enqueued',
    );

    return updated ?? task;
  }

  async getMyTasks(userId: string, query: PaginationQuery): Promise<PaginatedResult<ITask>> {
    return taskRepository.findByUser(userId, query);
  }

  async getTaskById(userId: string, taskId: string): Promise<ITask> {
    const task = await taskRepository.findByIdAndUser(taskId, userId);
    if (!task) {
      throw ApiError.notFound('Task not found');
    }
    return task;
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    const task = await taskRepository.findByIdAndUser(taskId, userId);
    if (!task) {
      throw ApiError.notFound('Task not found');
    }

    if (task.status === TaskStatus.PROCESSING) {
      throw ApiError.badRequest('Cannot delete a task that is currently processing');
    }

    await taskRepository.deleteByIdAndUser(taskId, userId);
    logger.info({ taskId, userId }, 'Task deleted');
  }

  async retryTask(userId: string, taskId: string): Promise<ITask> {
    const task = await taskRepository.findByIdAndUser(taskId, userId);
    if (!task) {
      throw ApiError.notFound('Task not found');
    }

    if (task.status !== TaskStatus.FAILED) {
      throw ApiError.badRequest('Only failed tasks can be retried');
    }

    const reset = await taskRepository.resetForRetry(taskId);
    if (!reset) {
      throw ApiError.internal('Failed to reset task for retry');
    }

    const jobPayload: TaskJobPayload = {
      taskId: reset._id.toString(),
      userId,
      inputText: reset.inputText,
      operation: reset.operation,
    };

    await taskQueueService.enqueue(jobPayload);

    await taskRepository.appendLog(
      reset._id.toString(),
      `[${new Date().toISOString()}] Retry job enqueued to BullMQ`,
    );

    const updated = await taskRepository.findById(reset._id.toString());

    logger.info({ taskId, userId }, 'Task retry enqueued');

    return updated ?? reset;
  }
}

export const taskService = new TaskService();
