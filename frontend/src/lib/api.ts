import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '@/lib/env';
import type {
  ApiSuccess,
  AuthResponse,
  PaginatedTasks,
  Task,
  TaskListParams,
  User,
} from '@/types';

const TOKEN_KEY = 'ai_task_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export const api = axios.create({
  baseURL: env.apiUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      clearToken();
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/register')) {
        window.location.href = `/login?redirect=${encodeURIComponent(path)}`;
      }
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Array<{ message: string }> } | undefined;
    if (data?.errors?.length) {
      return data.errors.map((e) => e.message).join(', ');
    }
    if (data?.message) return data.message;
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred';
}

export const authApi = {
  async register(payload: { name: string; email: string; password: string }) {
    const { data } = await api.post<ApiSuccess<AuthResponse>>('/auth/register', payload);
    return data.data;
  },
  async login(payload: { email: string; password: string }) {
    const { data } = await api.post<ApiSuccess<AuthResponse>>('/auth/login', payload);
    return data.data;
  },
  async me() {
    const { data } = await api.get<ApiSuccess<User>>('/auth/me');
    return data.data;
  },
};

export const tasksApi = {
  async list(params: TaskListParams = {}) {
    const { data } = await api.get<ApiSuccess<PaginatedTasks>>('/tasks', { params });
    return data.data;
  },
  async getById(id: string) {
    const { data } = await api.get<ApiSuccess<Task>>(`/tasks/${id}`);
    return data.data;
  },
  async create(payload: { title: string; inputText: string; operation: string }) {
    const { data } = await api.post<ApiSuccess<Task>>('/tasks', payload);
    return data.data;
  },
  async remove(id: string) {
    await api.delete(`/tasks/${id}`);
  },
  async retry(id: string) {
    const { data } = await api.post<ApiSuccess<Task>>(`/tasks/${id}/retry`);
    return data.data;
  },
};
