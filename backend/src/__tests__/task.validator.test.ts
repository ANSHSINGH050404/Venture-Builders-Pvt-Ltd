import { describe, it, expect } from 'vitest';
import { createTaskSchema, listTasksSchema } from '@validators/task.validator';

describe('task validators', () => {
  it('accepts a valid create task payload', () => {
    const result = createTaskSchema.safeParse({
      body: {
        title: 'My task',
        inputText: 'This is enough text for validation to pass.',
        operation: 'summarize',
      },
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid operation', () => {
    const result = createTaskSchema.safeParse({
      body: {
        title: 'My task',
        inputText: 'This is enough text for validation to pass.',
        operation: 'translate',
      },
    });
    expect(result.success).toBe(false);
  });

  it('applies list query defaults', () => {
    const result = listTasksSchema.safeParse({ query: {} });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.query.page).toBe(1);
      expect(result.data.query.limit).toBe(10);
    }
  });
});
