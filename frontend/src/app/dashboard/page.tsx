'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { TaskCard } from '@/components/tasks/task-card';
import { EmptyState } from '@/components/tasks/empty-state';
import { useTasks } from '@/hooks/use-tasks';
import type { TaskOperation, TaskStatus } from '@/types';

export default function DashboardPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState<TaskStatus | 'all'>('all');
  const [operation, setOperation] = useState<TaskOperation | 'all'>('all');

  const params = useMemo(
    () => ({
      page,
      limit: 9,
      search: search || undefined,
      status: status === 'all' ? undefined : status,
      operation: operation === 'all' ? undefined : operation,
      sortBy: 'createdAt',
      sortOrder: 'desc' as const,
    }),
    [page, search, status, operation],
  );

  const { data, isLoading, isError, error, isFetching } = useTasks(params);

  return (
    <ProtectedRoute>
      <div className="container mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Monitor AI tasks with realtime status updates
              {isFetching ? ' · refreshing…' : ''}
            </p>
          </div>
          <Button asChild>
            <Link href="/tasks/new">
              <Plus className="mr-1 h-4 w-4" />
              New Task
            </Link>
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <form
            className="relative md:col-span-2"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearch(searchInput.trim());
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search tasks..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search tasks"
            />
          </form>

          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as TaskStatus | 'all');
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="PROCESSING">Processing</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={operation}
            onValueChange={(value) => {
              setOperation(value as TaskOperation | 'all');
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by operation">
              <SelectValue placeholder="Operation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All operations</SelectItem>
              <SelectItem value="summarize">Summarize</SelectItem>
              <SelectItem value="sentiment">Sentiment</SelectItem>
              <SelectItem value="keywords">Keywords</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">
            Failed to load tasks: {(error as Error)?.message || 'Unknown error'}
          </div>
        ) : !data?.items.length ? (
          <EmptyState
            title="No tasks found"
            description={
              search || status !== 'all' || operation !== 'all'
                ? 'Try adjusting your filters or search query.'
                : 'Create your first AI task to get started.'
            }
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.items.map((task) => (
                <TaskCard key={task.id} task={task} />
              ))}
            </div>

            <div className="flex items-center justify-between border-t pt-4">
              <p className="text-sm text-muted-foreground">
                Page {data.pagination.page} of {data.pagination.totalPages} ·{' '}
                {data.pagination.total} total
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasPrev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
