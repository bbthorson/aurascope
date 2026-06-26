import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FeedManager } from './feed-manager';
import { readVocabulary, readClassification, writeClassification } from './lexicon-client';
import { classifyBlueskyPost } from '@/ai/flows/classify-bluesky-posts';
import { matchUserProfilesWithPosts } from '@/ai/flows/match-user-profiles-with-posts';

vi.mock('./lexicon-client', () => ({
  readVocabulary: vi.fn().mockResolvedValue([]),
  readClassification: vi.fn(),
  writeClassification: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/ai/flows/classify-bluesky-posts', () => ({
  classifyBlueskyPost: vi.fn(),
}));

vi.mock('@/ai/flows/match-user-profiles-with-posts', () => ({
  matchUserProfilesWithPosts: vi.fn(),
}));

describe('FeedManager Cursor Support', () => {
  const mockAgent = {
    app: {
      bsky: {
        feed: {
          getTimeline: vi.fn(),
          getFeed: vi.fn(),
        }
      }
    }
  } as any;

  it('should maintain a cursor for timeline', async () => {
    mockAgent.app.bsky.feed.getTimeline.mockResolvedValue({
      data: { feed: [], cursor: 'next-cursor' }
    });
    mockAgent.app.bsky.feed.getFeed.mockResolvedValue({
      data: { feed: [], cursor: 'feed-cursor' }
    });

    const manager = new FeedManager(mockAgent);
    // @ts-ignore
    expect(manager.getCursor('timeline')).toBeUndefined();
    
    await manager.aggregateFeeds({ limit: 10 });
    
    // @ts-ignore
    expect(manager.getCursor('timeline')).toBe('next-cursor');
  });
});

describe('FeedManager curateFeed (WURS)', () => {
  const mockAgent = {
    did: 'did:plc:user123',
  } as any;

  const mockVibeVector = {
    mars: 0.5,
    venus: 0.5,
    mercury: 0.5,
    moon: 0.5,
    saturn: 0.5,
  };

  const samplePosts = [
    {
      post: {
        uri: 'at://did:plc:123/app.bsky.feed.post/post1',
        cid: 'cid1',
        author: { handle: 'alice.bsky.social' },
        record: { text: 'I love startup life and hustle', createdAt: '2026-06-25T20:00:00Z' },
      }
    },
    {
      post: {
        uri: 'at://did:plc:123/app.bsky.feed.post/post2',
        cid: 'cid2',
        author: { handle: 'bob.bsky.social' },
        record: { text: 'Creating beautiful art and music', createdAt: '2026-06-25T20:01:00Z' },
      }
    }
  ] as any[];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should run Eco Mode: bypassing LLM classification and returning heuristically scored posts', async () => {
    const manager = new FeedManager(mockAgent);
    const result = await manager.curateFeed(samplePosts, mockVibeVector, { ecoMode: true });

    expect(classifyBlueskyPost).not.toHaveBeenCalled();
    expect(matchUserProfilesWithPosts).not.toHaveBeenCalled();
    expect(result.length).toBeLessThanOrEqual(3);
    expect(result[0].resonance_explanation).toContain('Eco Mode');
    const post1Result = result.find(r => r.uri === 'at://did:plc:123/app.bsky.feed.post/post1');
    expect(post1Result?.planet_label).toBe('Mars'); // startup life and hustle matches Mars keywords
  });

  it('should use PDS Cache when classification exists', async () => {
    // Make mock of other post fail/miss
    vi.mocked(readClassification).mockImplementation(async (agent, did, uri) => {
      if (uri === 'at://did:plc:123/app.bsky.feed.post/post1') {
        return {
          postUri: 'at://did:plc:123/app.bsky.feed.post/post1',
          planetLabel: 'Mars',
          vibeScore: 0.9,
          resonanceExplanation: 'Cached explanation',
          createdAt: '2026-06-25T20:00:00Z',
        };
      }
      return null;
    });

    vi.mocked(classifyBlueskyPost).mockResolvedValue({
      planetLabel: 'Venus',
      vibeScore: 0.8,
      resonance_explanation: 'Fresh explanation',
    });

    vi.mocked(matchUserProfilesWithPosts).mockImplementation(async ({ posts }) => {
      return posts.map(p => ({
        ...p,
        resonance_explanation: p.resonance_explanation || '',
      }));
    });

    const manager = new FeedManager(mockAgent);
    const result = await manager.curateFeed(samplePosts, mockVibeVector);

    // post1 is in cache, post2 is not
    expect(readClassification).toHaveBeenCalledWith(mockAgent, 'did:plc:user123', 'at://did:plc:123/app.bsky.feed.post/post1');
    expect(readClassification).toHaveBeenCalledWith(mockAgent, 'did:plc:user123', 'at://did:plc:123/app.bsky.feed.post/post2');
    
    // classifyBlueskyPost should only be called once (for post2)
    expect(classifyBlueskyPost).toHaveBeenCalledTimes(1);
    
    // Result should contain the cached values for post1
    const p1 = result.find(p => p.uri === 'at://did:plc:123/app.bsky.feed.post/post1');
    expect(p1).toBeDefined();
    expect(p1?.vibe_score).toBe(0.9);
    expect(p1?.resonance_explanation).toBe('Cached explanation');
  });

  it('should call LLM and write back to PDS on cache miss', async () => {
    vi.mocked(readClassification).mockResolvedValue(null);
    vi.mocked(classifyBlueskyPost).mockResolvedValue({
      planetLabel: 'Venus',
      vibeScore: 0.85,
      resonance_explanation: 'Freshly classified',
    });
    vi.mocked(matchUserProfilesWithPosts).mockImplementation(async ({ posts }) => {
      return posts.map(p => ({
        ...p,
        resonance_explanation: p.resonance_explanation || '',
      }));
    });

    const manager = new FeedManager(mockAgent);
    await manager.curateFeed(samplePosts, mockVibeVector);

    expect(classifyBlueskyPost).toHaveBeenCalled();
    // Verify it writes back to PDS
    expect(writeClassification).toHaveBeenCalled();
  });
});
