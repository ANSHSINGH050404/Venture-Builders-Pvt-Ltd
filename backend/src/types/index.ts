import { Request } from 'express';
import { Types } from 'mongoose';

export enum TaskStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum TaskOperation {
  SUMMARIZE = 'summarize',
  SENTIMENT = 'sentiment',
  KEYWORDS = 'keywords',
}

export interface JwtPayload {
  userId: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

export interface PaginationQuery {
  page: number;
  limit: number;
  search?: string;
  status?: TaskStatus;
  operation?: TaskOperation;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface TaskJobPayload {
  taskId: string;
  userId: string;
  inputText: string;
  operation: TaskOperation;
}

export type TaskEventType = 'task:started' | 'task:completed' | 'task:failed' | 'task:updated';

export interface TaskEventPayload {
  type: TaskEventType;
  taskId: string;
  userId: string;
  status: TaskStatus;
  result?: unknown;
  error?: string | null;
  timestamp: string;
}

export type ObjectId = Types.ObjectId;
