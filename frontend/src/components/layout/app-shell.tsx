'use client';

import { useTaskEvents } from '@/hooks/use-task-events';

export function AppShell({ children }: { children: React.ReactNode }) {
  useTaskEvents();
  return <>{children}</>;
}
