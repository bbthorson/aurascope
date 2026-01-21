import { describe, it, expect } from 'vitest';
import { MatchUserProfilesWithPostsInputSchema } from './match-user-profiles-with-posts';

describe('MatchUserProfilesWithPostsInputSchema', () => {
  const validVibe = {
    mars: 0.5,
    venus: 0.5,
    mercury: 0.5,
    moon: 0.5,
    saturn: 0.5,
  };

  const validPost = {
    uri: 'at://did:plc:123/app.bsky.feed.post/456',
    text: 'Hello world',
    planet_label: 'Mars' as const,
    vibe_score: 0.8,
    created_at: new Date().toISOString(),
    author: {
      handle: 'test.bsky.social',
      displayName: 'Test User',
      avatar: 'https://example.com/avatar.jpg',
    },
  };

  it('should accept valid inputs', () => {
    const input = {
      userVibeVector: validVibe,
      posts: [validPost],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('should reject javascript: protocol in avatar', () => {
    const input = {
      userVibeVector: validVibe,
      posts: [
        {
          ...validPost,
          author: {
            ...validPost.author,
            avatar: 'javascript:alert(1)',
          },
        },
      ],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it('should reject invalid protocols in uri', () => {
     const input = {
      userVibeVector: validVibe,
      posts: [
        {
          ...validPost,
           uri: 'javascript:alert(1)',
        },
      ],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});
