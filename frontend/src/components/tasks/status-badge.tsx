import { Badge } from '@/components/ui/badge';
import type { TaskStatus } from '@/types';

const map: Record<
  TaskStatus,
  { label: string; variant: 'secondary' | 'info' | 'success' | 'destructive' }
> = {
  PENDING: { label: 'Pending', variant: 'secondary' },
  PROCESSING: { label: 'Processing', variant: 'info' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  FAILED: { label: 'Failed', variant: 'destructive' },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const config = map[status] ?? map.PENDING;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
