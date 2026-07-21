import { Response } from 'express';
import { taskService } from '@services/task.service';
import { asyncHandler } from '@utils/asyncHandler';
import { sendSuccess, sendCreated, sendNoContent } from '@utils/response';
import { AuthenticatedRequest, PaginationQuery } from '@/types';

export class TaskController {
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const task = await taskService.createTask(req.user!.id, req.body);
    return sendCreated(res, task, 'Task created successfully');
  });

  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const query = req.query as unknown as PaginationQuery;
    const result = await taskService.getMyTasks(req.user!.id, query);
    return sendSuccess(res, result, 'Tasks retrieved successfully');
  });

  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const taskId = String(req.params.id);
    const task = await taskService.getTaskById(req.user!.id, taskId);
    return sendSuccess(res, task, 'Task retrieved successfully');
  });

  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const taskId = String(req.params.id);
    await taskService.deleteTask(req.user!.id, taskId);
    return sendNoContent(res);
  });

  retry = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const taskId = String(req.params.id);
    const task = await taskService.retryTask(req.user!.id, taskId);
    return sendSuccess(res, task, 'Task retry initiated');
  });
}

export const taskController = new TaskController();
