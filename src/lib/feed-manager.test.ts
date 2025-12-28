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
});
