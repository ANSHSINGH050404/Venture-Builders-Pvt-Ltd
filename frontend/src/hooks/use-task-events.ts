'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { subscribeTaskEvents } from '@/lib/socket';
import { getToken } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import type { TaskEventPayload } from '@/types';
import { useAuth } from '@/providers/auth-provider';

export function useTaskEvents() {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!isAuthenticated || !getToken()) return;

    const handler = (event: TaskEventPayload) => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['task', event.taskId] });

      if (event.type === 'task:started') {
        toast({
          title: 'Task started',
          description: `Task ${event.taskId.slice(-6)} is now processing.`,
        });
      } else if (event.type === 'task:completed') {
        toast({
          title: 'Task completed',
          description: `Task ${event.taskId.slice(-6)} finished successfully.`,
          variant: 'success',
        });
      } else if (event.type === 'task:failed') {
        toast({
          title: 'Task failed',
          description: event.error || `Task ${event.taskId.slice(-6)} failed.`,
          variant: 'destructive',
        });
      }
    };

    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = subscribeTaskEvents(handler);
    } catch {
      // ignore socket failures; REST still works
    }

    return () => {
      unsubscribe?.();
    };
  }, [isAuthenticated, queryClient, toast]);
}
