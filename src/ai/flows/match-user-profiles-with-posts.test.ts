
import { describe, it, expect } from 'vitest';
import { MatchUserProfilesWithPostsInputSchema } from './match-user-profiles-with-posts';

describe('MatchUserProfilesWithPostsInputSchema', () => {
  const validVibe = {
    mars: 0.2,
    venus: 0.2,
    mercury: 0.2,
    moon: 0.2,
    saturn: 0.2,
  };

  const validPost = {
    uri: 'at://did:plc:123/app.bsky.feed.post/123',
    text: 'Hello world',
    planet_label: 'Mars',
    vibe_score: 0.9,
    created_at: '2023-01-01T00:00:00Z',
    author: {
      handle: 'alice.bsky.social',
      displayName: 'Alice',
      avatar: 'https://cdn.bsky.app/img/avatar/123.jpg',
    },
  };

  it('accepts valid input', () => {
    const input = {
      userVibeVector: validVibe,
      posts: [validPost],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  // This test is expected to fail initially (until I implement the fix)
  it('rejects dangerous URIs (javascript:)', () => {
    const dangerousPost = {
      ...validPost,
      uri: 'javascript:alert(1)',
    };
    const input = {
      userVibeVector: validVibe,
      posts: [dangerousPost],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    // Currently it accepts it because no refinement
    // I will assert what I WANT it to do (reject), so this test should FAIL now
    expect(result.success).toBe(false);
  });

   // This test is expected to fail initially
  it('rejects dangerous Avatar URLs (javascript:)', () => {
    const dangerousPost = {
      ...validPost,
      author: {
        ...validPost.author,
        avatar: 'javascript:alert(1)',
      },
    };
    const input = {
      userVibeVector: validVibe,
      posts: [dangerousPost],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it('rejects dangerous Avatar URLs (http:)', () => {
     const dangerousPost = {
      ...validPost,
      author: {
        ...validPost.author,
        avatar: 'http://insecure.com/image.jpg',
      },
    };
    const input = {
      userVibeVector: validVibe,
      posts: [dangerousPost],
    };
    const result = MatchUserProfilesWithPostsInputSchema.safeParse(input);
    expect(result.success).toBe(false);
  });
});
