import { describe, it, expect } from 'vitest';
import { loginSchema } from './schema';

describe('Login Schema Validation', () => {
  it('should accept valid handles', () => {
    const validHandles = [
      'jay.bsky.social',
      'bob.com',
      'alice.test.net',
      '@jay.bsky.social', // Optional @ is allowed
      'user-name.domain.co'
    ];

    validHandles.forEach(handle => {
      const result = loginSchema.safeParse({ identifier: handle });
      expect(result.success).toBe(true);
    });
  });

  it('should reject invalid handles', () => {
    const invalidHandles = [
      '', // Empty
      'jay', // No dot
      'jay@bsky', // Invalid char @ in middle
      'javascript:alert(1)', // Scheme
      'handle with spaces',
      'user..name', // Double dot might be valid in some DNS, but usually typo.
                    // Our regex allows it currently ([\w.-]+), but let's check if we want to restrict it.
                    // For now, simple regex allows it, but let's focus on dangerous chars.
      '<script>',
      '../../etc/passwd'
    ];

    // Explicitly test characters not allowed by regex
    const dangerous = [
      'user; DROP TABLE',
      'user" OR "1"="1'
    ];

    [...invalidHandles, ...dangerous].forEach(handle => {
        // Some of these might pass the regex if I wasn't careful (e.g. user..name passes regex but might be weird)
        // Let's refine the test expectations based on the actual regex I wrote: ^@?[a-zA-Z0-9.-]+$

        // 'jay' fails the .refine check (must include dot)
        // 'jay@bsky' fails regex (only one optional leading @ allowed, @ in middle not allowed)

        const result = loginSchema.safeParse({ identifier: handle });
        expect(result.success, `Expected '${handle}' to fail validation`).toBe(false);
    });
  });

  it('should enforce minimum length', () => {
     // Regex allows short strings, but refine checks length >= 3
     const short = 'a.b';
     const result = loginSchema.safeParse({ identifier: short });
     expect(result.success).toBe(true); // 3 chars is fine

     const tooShort = 'a.';
     const result2 = loginSchema.safeParse({ identifier: tooShort });
     expect(result2.success).toBe(false);
  });
});
