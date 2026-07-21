'use client';

import Link from 'next/link';
import { Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/tasks/status-badge';
import { formatDate } from '@/lib/utils';
import type { Task } from '@/types';

export function TaskCard({ task }: { task: Task }) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-lg">{task.title}</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="capitalize">
              {task.operation}
            </Badge>
            <StatusBadge status={task.status} />
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/tasks/${task.id}`}>
            <Eye className="mr-1 h-4 w-4" />
            View
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <p className="line-clamp-2 text-sm text-muted-foreground">{task.inputText}</p>
        <p className="mt-3 text-xs text-muted-foreground">Created {formatDate(task.createdAt)}</p>
      </CardContent>
    </Card>
  );
}
