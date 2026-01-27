import { describe, it, expect, vi } from 'vitest';
import { FeedManager } from './feed-manager';
import { AppBskyFeedDefs } from '@atproto/api';

describe('FeedManager Aggregation Optimization Verification', () => {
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

    const createPost = (uri: string, text: string): AppBskyFeedDefs.FeedViewPost => ({
        post: {
            uri,
            cid: 'cid',
            author: { did: 'did', handle: 'handle' } as any,
            record: { text, createdAt: new Date().toISOString() } as any,
            indexedAt: new Date().toISOString(),
            likeCount: 0,
            replyCount: 0,
            repostCount: 0,
        },
    });

    it('should aggregate and deduplicate feeds correctly (first-wins)', async () => {
        // Timeline posts: A, B
        const timelinePosts = [createPost('uri:A', 'Post A'), createPost('uri:B', 'Post B')];

        // Cohort 1 posts: B (duplicate), C
        const cohort1Posts = [createPost('uri:B', 'Post B Duplicate'), createPost('uri:C', 'Post C')];

        // Cohort 2 posts: A (duplicate), D
        const cohort2Posts = [createPost('uri:A', 'Post A Duplicate'), createPost('uri:D', 'Post D')];

        mockAgent.app.bsky.feed.getTimeline.mockResolvedValue({
            data: { feed: timelinePosts }
        });

        // Mock getFeed to return cohort1 then cohort2
        mockAgent.app.bsky.feed.getFeed
            .mockResolvedValueOnce({ data: { feed: cohort1Posts } })
            .mockResolvedValueOnce({ data: { feed: cohort2Posts } });

        const manager = new FeedManager(mockAgent);

        // Use 2 cohort feeds
        const result = await manager.aggregateFeeds({
            limit: 10,
            cohortFeeds: ['cohort1', 'cohort2']
        });

        // Expected order: A, B (from timeline), C (from cohort 1), D (from cohort 2)
        // Duplicates B and A from cohorts should be ignored.

        expect(result).toHaveLength(4);
        const uris = result.map(p => p.post.uri);
        expect(uris).toEqual(['uri:A', 'uri:B', 'uri:C', 'uri:D']);

        // Verify "first-wins": The post object for B should be the one from Timeline (text "Post B"), not "Post B Duplicate"
        const postB = result.find(p => p.post.uri === 'uri:B');
        expect((postB?.post.record as any).text).toBe('Post B');
    });

    it('should handle empty feeds', async () => {
        mockAgent.app.bsky.feed.getTimeline.mockResolvedValue({ data: { feed: [] } });
        mockAgent.app.bsky.feed.getFeed.mockResolvedValue({ data: { feed: [] } });

        const manager = new FeedManager(mockAgent);
        const result = await manager.aggregateFeeds({ limit: 10 });
        expect(result).toHaveLength(0);
    });
});
