'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw, Trash2 } from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/tasks/status-badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useDeleteTask, useRetryTask, useTask } from '@/hooks/use-tasks';
import { formatDate } from '@/lib/utils';
import { getErrorMessage } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';

function ResultView({ result }: { result: unknown }) {
  if (result == null) {
    return <p className="text-sm text-muted-foreground">No result yet.</p>;
  }

  if (typeof result === 'object' && result !== null) {
    const obj = result as Record<string, unknown>;
    if ('summary' in obj) {
      return <p className="whitespace-pre-wrap text-sm leading-relaxed">{String(obj.summary)}</p>;
    }
    if ('keywords' in obj && Array.isArray(obj.keywords)) {
      return (
        <div className="flex flex-wrap gap-2">
          {(obj.keywords as string[]).map((kw) => (
            <Badge key={kw} variant="secondary">
              {kw}
            </Badge>
          ))}
        </div>
      );
    }
    if ('label' in obj || 'sentiment' in obj) {
      return (
        <div className="space-y-1 text-sm">
          <p>
            <span className="font-medium">Label:</span> {String(obj.label ?? obj.sentiment)}
          </p>
          {'score' in obj && (
            <p>
              <span className="font-medium">Score:</span>{' '}
              {typeof obj.score === 'number' ? obj.score.toFixed(4) : String(obj.score)}
            </p>
          )}
        </div>
      );
    }
  }

  return (
    <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
      {JSON.stringify(result, null, 2)}
    </pre>
  );
}

export default function TaskDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { toast } = useToast();
  const { data: task, isLoading, isError, error } = useTask(id);
  const deleteTask = useDeleteTask();
  const retryTask = useRetryTask();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask.mutateAsync(id);
      toast({ title: 'Task deleted', variant: 'success' });
      router.push('/dashboard');
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: getErrorMessage(err),
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleRetry = async () => {
    try {
      await retryTask.mutateAsync(id);
      toast({
        title: 'Retry queued',
        description: 'The task has been re-enqueued for processing.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Retry failed',
        description: getErrorMessage(err),
        variant: 'destructive',
      });
    }
  };

  return (
    <ProtectedRoute>
      <div className="container mx-auto max-w-4xl space-y-6 px-4 py-8">
        <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard')}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to dashboard
        </Button>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : isError || !task ? (
          <Card>
            <CardContent className="p-6 text-destructive">
              {getErrorMessage(error) || 'Task not found'}
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">{task.title}</h1>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="capitalize">
                    {task.operation}
                  </Badge>
                  <StatusBadge status={task.status} />
                  <span className="text-sm text-muted-foreground">
                    Created {formatDate(task.createdAt)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {task.status === 'FAILED' && (
                  <Button
                    variant="secondary"
                    onClick={handleRetry}
                    disabled={retryTask.isPending}
                  >
                    <RefreshCw className="mr-1 h-4 w-4" />
                    {retryTask.isPending ? 'Retrying…' : 'Retry'}
                  </Button>
                )}

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      disabled={task.status === 'PROCESSING' || deleting}
                    >
                      <Trash2 className="mr-1 h-4 w-4" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this task?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. The task and its results will be permanently
                        removed.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Input</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{task.inputText}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Result</CardTitle>
              </CardHeader>
              <CardContent>
                {task.status === 'FAILED' && task.error ? (
                  <p className="text-sm text-destructive">{task.error}</p>
                ) : (
                  <ResultView result={task.result} />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Logs</CardTitle>
              </CardHeader>
              <CardContent>
                {task.logs?.length ? (
                  <ul className="space-y-2 font-mono text-xs text-muted-foreground">
                    {task.logs.map((log, index) => (
                      <li key={`${index}-${log}`} className="rounded bg-muted/60 px-3 py-2">
                        {log}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No logs yet.</p>
                )}
                <p className="mt-4 text-xs text-muted-foreground">
                  Attempts: {task.attempts} · Updated {formatDate(task.updatedAt)}
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
