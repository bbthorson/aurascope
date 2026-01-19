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

  it('should deduplicate posts across feeds', async () => {
    const post1 = { post: { uri: 'uri1', record: {}, author: { handle: 'h1' } } };
    const post2 = { post: { uri: 'uri2', record: {}, author: { handle: 'h2' } } };
    const post3 = { post: { uri: 'uri1', record: {}, author: { handle: 'h1' } } }; // Duplicate of 1

    mockAgent.app.bsky.feed.getTimeline.mockResolvedValue({
      data: { feed: [post1], cursor: 'next-cursor' }
    });
    // Return post2 and post3 for the cohort feed
    mockAgent.app.bsky.feed.getFeed.mockResolvedValue({
      data: { feed: [post2, post3], cursor: 'feed-cursor' }
    });

    const manager = new FeedManager(mockAgent);
    const posts = await manager.aggregateFeeds({ limit: 10, cohortFeeds: ['feed-uri'] });

    expect(posts).toHaveLength(2);
    // Timeline comes first
    expect(posts[0].post.uri).toBe('uri1');
    // Cohort next, but duplicate uri1 is skipped
    expect(posts[1].post.uri).toBe('uri2');
  });
});
