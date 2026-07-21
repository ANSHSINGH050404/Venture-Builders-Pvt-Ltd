import { z } from 'zod';
import { TaskOperation, TaskStatus } from '@/types';

export const createTaskSchema = z.object({
  body: z.object({
    title: z
      .string({ required_error: 'Title is required' })
      .trim()
      .min(1, 'Title is required')
      .max(200, 'Title must not exceed 200 characters'),
    inputText: z
      .string({ required_error: 'Input text is required' })
      .trim()
      .min(10, 'Input text must be at least 10 characters')
      .max(50000, 'Input text must not exceed 50000 characters'),
    operation: z.nativeEnum(TaskOperation, {
      errorMap: () => ({ message: 'Operation must be summarize, sentiment, or keywords' }),
    }),
  }),
});

export const taskIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid task ID'),
  }),
});

export const listTasksSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().optional(),
    status: z.nativeEnum(TaskStatus).optional(),
    operation: z.nativeEnum(TaskOperation).optional(),
    sortBy: z.enum(['createdAt', 'updatedAt', 'title', 'status', 'operation']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  }),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>['body'];
export type ListTasksQuery = z.infer<typeof listTasksSchema>['query'];
