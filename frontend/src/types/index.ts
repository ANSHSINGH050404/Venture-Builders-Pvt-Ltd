export type TaskStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type TaskOperation = 'summarize' | 'sentiment' | 'keywords';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  inputText: string;
  operation: TaskOperation;
  status: TaskStatus;
  result: unknown;
  error: string | null;
  logs: string[];
  attempts: number;
  user: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedTasks {
  items: Task[];
  pagination: Pagination;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  errors?: Array<{ field?: string; message: string }>;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface TaskEventPayload {
  type: 'task:started' | 'task:completed' | 'task:failed' | 'task:updated';
  taskId: string;
  userId: string;
  status: TaskStatus;
  result?: unknown;
  error?: string | null;
  timestamp: string;
}

export interface TaskListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: TaskStatus | '';
  operation?: TaskOperation | '';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
