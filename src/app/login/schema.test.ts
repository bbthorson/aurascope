
import { describe, it, expect } from 'vitest';
import { z } from 'zod';

const loginSchema = z.object({
  identifier: z
    .string()
    .min(1, { message: 'Bluesky handle is required' })
    .regex(/^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/, {
      message: 'Invalid handle format (e.g., handle.bsky.social)',
    }),
});

describe('Login Validation Schema', () => {
  it('should validate correct handles', () => {
    expect(loginSchema.safeParse({ identifier: 'jay.bsky.social' }).success).toBe(true);
    expect(loginSchema.safeParse({ identifier: 'my.domain.com' }).success).toBe(true);
    expect(loginSchema.safeParse({ identifier: 'sub.domain.co.uk' }).success).toBe(true);
  });

  it('should invalidate incorrect handles', () => {
    expect(loginSchema.safeParse({ identifier: 'invalid_handle' }).success).toBe(false); // No dot
    expect(loginSchema.safeParse({ identifier: 'invalid space.com' }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: '<script>' }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: 'user@domain.com' }).success).toBe(false); // Email format not handle
    expect(loginSchema.safeParse({ identifier: '-start.com' }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: 'end-.com' }).success).toBe(false);
  });
});
