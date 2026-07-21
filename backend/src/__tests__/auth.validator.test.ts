import { describe, it, expect } from 'vitest';
import { registerSchema, loginSchema } from '@validators/auth.validator';

describe('auth validators', () => {
  it('accepts valid register payload', () => {
    const result = registerSchema.safeParse({
      body: {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password1',
      },
    });
    expect(result.success).toBe(true);
  });

  it('rejects weak password', () => {
    const result = registerSchema.safeParse({
      body: {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'weak',
      },
    });
    expect(result.success).toBe(false);
  });

  it('accepts valid login payload', () => {
    const result = loginSchema.safeParse({
      body: {
        email: 'jane@example.com',
        password: 'Password1',
      },
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid email on login', () => {
    const result = loginSchema.safeParse({
      body: {
        email: 'not-an-email',
        password: 'Password1',
      },
    });
    expect(result.success).toBe(false);
  });
});
