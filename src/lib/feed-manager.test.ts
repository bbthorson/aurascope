import { describe, it, expect, vi } from 'vitest';
import { FeedManager } from './feed-manager';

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

  it('should deduplicate posts from timeline and cohort feeds', async () => {
    const postA = { post: { uri: 'uri-a', cid: 'cid-a' } };
    const postB = { post: { uri: 'uri-b', cid: 'cid-b' } };
    const postC = { post: { uri: 'uri-c', cid: 'cid-c' } };

    // Timeline returns A and B
    mockAgent.app.bsky.feed.getTimeline.mockResolvedValue({
      data: { feed: [postA, postB], cursor: 't-cursor' }
    });

    // Cohort returns B and C (B is duplicate)
    mockAgent.app.bsky.feed.getFeed.mockResolvedValue({
      data: { feed: [postB, postC], cursor: 'c-cursor' }
    });

    const manager = new FeedManager(mockAgent);
    const result = await manager.aggregateFeeds({ limit: 10, cohortFeeds: ['cohort-uri'] });

    expect(result).toHaveLength(3);
    const uris = result.map(p => p.post.uri);
    expect(uris).toContain('uri-a');
    expect(uris).toContain('uri-b');
    expect(uris).toContain('uri-c');
  });
});
