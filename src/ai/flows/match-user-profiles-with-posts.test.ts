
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

  // Type inference hack: we know the structure but TS needs to be happy with "as const" or explicit type
  const validPost = {
    uri: 'at://did:plc:123/app.bsky.feed.post/456',
    text: 'Hello world',
    planet_label: 'Mars',
    vibe_score: 0.9,
    created_at: '2023-01-01T00:00:00Z',
    author: {
      handle: 'alice.bsky.social',
      displayName: 'Alice',
      avatar: 'https://cdn.bsky.app/img/avatar/plain/did:plc:123/bafkreia.../image.jpg',
    },
  } as const; // as const might help but Zod parse handles raw objects

  it('accepts valid input', () => {
    const input = {
      userVibeVector: validUserVibe,
      posts: [validPost],
    };
    expect(() => MatchUserProfilesWithPostsInputSchema.parse(input)).not.toThrow();
  });

  it('rejects javascript: avatar URL', () => {
    const input = {
      userVibeVector: validUserVibe,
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
    // Sentinel: This should throw if strict protocol validation is in place
    expect(() => MatchUserProfilesWithPostsInputSchema.parse(input)).toThrow();
  });

  it('rejects javascript: uri', () => {
    const input = {
      userVibeVector: validUserVibe,
      posts: [
        {
          ...validPost,
          uri: 'javascript:alert(1)',
        },
      ],
    };
    // Sentinel: This should throw if strict protocol validation is in place
    expect(() => MatchUserProfilesWithPostsInputSchema.parse(input)).toThrow();
  });
});
