import { describe, it, expect } from 'vitest';
import { MatchUserProfilesWithPostsInputSchema } from './match-user-profiles-with-posts';

describe('MatchUserProfilesWithPostsInputSchema', () => {
  const validUserVibeVector = {
    mars: 0.5,
    venus: 0.5,
    mercury: 0.5,
    moon: 0.5,
    saturn: 0.5,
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
      avatar: 'https://cdn.bsky.app/avatar.jpg',
    },
  };

  it('accepts valid input with at:// URI', () => {
    const input = {
      userVibeVector: validUserVibeVector,
      posts: [validPost],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('accepts valid input with https:// URI', () => {
    const input = {
      userVibeVector: validUserVibeVector,
      posts: [{ ...validPost, uri: 'https://bsky.app/profile/user/post/123' }],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it('rejects javascript: URI in post uri', () => {
    const input = {
      userVibeVector: validUserVibeVector,
      posts: [{ ...validPost, uri: 'javascript:alert(1)' }],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it('rejects javascript: URI in author avatar', () => {
    const input = {
      userVibeVector: validUserVibeVector,
      posts: [{ ...validPost, author: { ...validPost.author, avatar: 'javascript:alert(1)' } }],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});
