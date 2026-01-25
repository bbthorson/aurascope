import { describe, it, expect } from 'vitest';
import { MatchUserProfilesWithPostsInputSchema } from './match-user-profiles-with-posts';

describe('MatchUserProfilesWithPostsInputSchema', () => {
  const validUserVibe = {
    mars: 0.2,
    venus: 0.2,
    mercury: 0.2,
    moon: 0.2,
    saturn: 0.2,
  };

  const validPost = {
    uri: 'at://did:plc:123/app.bsky.feed.post/456',
    text: 'Hello world',
    planet_label: 'Mars',
    vibe_score: 0.8,
    created_at: '2023-01-01T00:00:00Z',
    author: {
      handle: 'user.bsky.social',
      displayName: 'User',
      avatar: 'https://cdn.bsky.app/img/avatar/plain/did:plc:123/bafkrei...@jpeg',
    },
  };

  it('validates a correct input', () => {
    const input = {
      userVibeVector: validUserVibe,
      posts: [validPost],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('accepts https:// URI for post', () => {
    const input = {
      userVibeVector: validUserVibe,
      posts: [{ ...validPost, uri: 'https://bsky.app/profile/user/post/123' }],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('rejects javascript: URI', () => {
    const input = {
      userVibeVector: validUserVibe,
      posts: [{ ...validPost, uri: 'javascript:alert(1)' }],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Invalid URI protocol');
    }
  });

  it('rejects http:// avatar (must be https)', () => {
    const input = {
      userVibeVector: validUserVibe,
      posts: [{
        ...validPost,
        author: {
          ...validPost.author,
          avatar: 'http://insecure.com/img.jpg',
        },
      }],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it('rejects javascript: avatar', () => {
    const input = {
      userVibeVector: validUserVibe,
      posts: [{
        ...validPost,
        author: {
          ...validPost.author,
          avatar: 'javascript:alert(1)',
        },
      }],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});
