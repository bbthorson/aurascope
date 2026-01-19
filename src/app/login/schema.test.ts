import { describe, it, expect } from 'vitest';
import { loginSchema } from './schema';

describe('Login Schema Validation', () => {
  it('validates correct handles', () => {
    const validHandles = [
      'alice.bsky.social',
      'bob.com',
      'jay.foo.bar',
      'user-name.bsky.social',
      '123.bsky.social',
      'a.b.c.de',
    ];

    validHandles.forEach((handle) => {
      const result = loginSchema.safeParse({ identifier: handle });
      expect(result.success, `Expected ${handle} to be valid`).toBe(true);
    });
  });

  it('rejects invalid handles', () => {
    const invalidHandles = [
      '',                     // Empty
      '@alice.bsky.social',   // Contains @
      'alice',                // No TLD
      'alice.',               // Trailing dot
      '.alice',               // Leading dot
      'alice..bsky.social',   // Double dot
      'alice.bsky.s',         // TLD too short (regex allows 2+, wait. 's' is 1 char. regex expects {2,})
      '-alice.bsky.social',   // Label starts with hyphen
      'alice-.bsky.social',   // Label ends with hyphen
      'alice .bsky.social',   // Space
      'alice.bsky.social/path', // Path
      'https://alice.bsky.social', // Protocol
    ];

    invalidHandles.forEach((handle) => {
      const result = loginSchema.safeParse({ identifier: handle });
      expect(result.success, `Expected ${handle} to be invalid`).toBe(false);
    });
  });

  it('normalizes input (trim and lowercase)', () => {
    const result = loginSchema.parse({ identifier: '  Alice.Bsky.Social  ' });
    expect(result.identifier).toBe('alice.bsky.social');
  });

  it('provides specific error for @ symbol', () => {
    const result = loginSchema.safeParse({ identifier: '@alice.bsky.social' });
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('without the @ symbol');
    }
  });
});
