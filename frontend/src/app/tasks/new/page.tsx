'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCreateTask } from '@/hooks/use-tasks';
import { getErrorMessage } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  inputText: z
    .string()
    .min(10, 'Input text must be at least 10 characters')
    .max(50000, 'Input text is too long'),
  operation: z.enum(['summarize', 'sentiment', 'keywords'], {
    required_error: 'Select an operation',
  }),
});

type FormValues = z.infer<typeof schema>;

export default function CreateTaskPage() {
  const router = useRouter();
  const createTask = useCreateTask();
  const { toast } = useToast();
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      operation: 'summarize',
    },
  });

  const operation = watch('operation');

  const onSubmit = async (values: FormValues) => {
    try {
      const task = await createTask.mutateAsync(values);
      setSuccess(true);
      toast({
        title: 'Task created',
        description: 'Your task has been queued for processing.',
        variant: 'success',
      });
      router.push(`/tasks/${task.id}`);
    } catch (error) {
      toast({
        title: 'Failed to create task',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    }
  };

  return (
    <ProtectedRoute>
      <div className="container mx-auto max-w-2xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Create AI Task</CardTitle>
            <CardDescription>
              Choose an operation and provide text for the worker to process.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" placeholder="e.g. Summarize product review" {...register('title')} />
                {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="operation">Operation</Label>
                <Select
                  value={operation}
                  onValueChange={(value) =>
                    setValue('operation', value as FormValues['operation'], {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger id="operation" aria-label="Operation">
                    <SelectValue placeholder="Select operation" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="summarize">Summarize</SelectItem>
                    <SelectItem value="sentiment">Sentiment</SelectItem>
                    <SelectItem value="keywords">Keywords</SelectItem>
                  </SelectContent>
                </Select>
                {errors.operation && (
                  <p className="text-sm text-destructive">{errors.operation.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="inputText">Input text</Label>
                <Textarea
                  id="inputText"
                  placeholder="Paste the text you want to analyze..."
                  rows={10}
                  {...register('inputText')}
                />
                {errors.inputText && (
                  <p className="text-sm text-destructive">{errors.inputText.message}</p>
                )}
              </div>

              {createTask.isError && (
                <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                  {getErrorMessage(createTask.error)}
                </div>
              )}

              {success && (
                <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
                  Task created successfully. Redirecting…
                </div>
              )}

              <div className="flex gap-3">
                <Button type="submit" disabled={createTask.isPending || success}>
                  {createTask.isPending ? 'Creating…' : 'Create Task'}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
