
import { describe, it, expect } from 'vitest';
import { MatchUserProfilesWithPostsInputSchema } from './match-user-profiles-with-posts';

describe('Match User Profiles Schema Security', () => {
  // Helper to create a valid base input
  const baseInput = {
    userVibeVector: {
      mars: 0,
      venus: 0,
      mercury: 0,
      moon: 0,
      saturn: 0,
    },
    posts: [
      {
        uri: 'at://did:plc:123/app.bsky.feed.post/456',
        text: 'hello',
        planet_label: 'Mars',
        vibe_score: 1,
        created_at: '2023-01-01',
        author: {
          handle: 'test.bsky.social',
          avatar: 'https://example.com/image.jpg',
        },
      },
    ],
  };

  it('should reject javascript: URLs for avatar', () => {
    const input = JSON.parse(JSON.stringify(baseInput));
    input.posts[0].author.avatar = 'javascript:alert(1)';

    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      const msgs = result.error.issues.map(i => i.message);
      const caughtByRefine = msgs.some(m => m.includes('Avatar URL must be https://'));
      const caughtByUrl = msgs.some(m => m.includes('Invalid url'));
      expect(caughtByRefine || caughtByUrl).toBe(true);
    }
  });

  it('should reject http: URLs for avatar', () => {
    const input = JSON.parse(JSON.stringify(baseInput));
    input.posts[0].author.avatar = 'http://example.com/image.jpg';

    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
         // It might fail on nested path, so we check if any issue has the message
         expect(JSON.stringify(result.error)).toContain('Avatar URL must be https://');
    }
  });

  it('should accept valid https: URLs for avatar', () => {
    const input = JSON.parse(JSON.stringify(baseInput));
    input.posts[0].author.avatar = 'https://example.com/image.jpg';

    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('should reject invalid URI protocols', () => {
    const input = JSON.parse(JSON.stringify(baseInput));
    input.posts[0].uri = 'ftp://example.com';

    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(JSON.stringify(result.error)).toContain('URI must start with at:// or https://');
    }
  });

  it('should accept valid at:// URIs', () => {
    const input = JSON.parse(JSON.stringify(baseInput));
    input.posts[0].uri = 'at://did:plc:123/app.bsky.feed.post/456';

    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });
});
