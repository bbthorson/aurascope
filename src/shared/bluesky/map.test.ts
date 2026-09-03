import { describe, it, expect } from 'vitest';
import type { AppBskyFeedDefs } from '@atproto/api';
import { mapFeed, mapPost, mapThread, MAX_REPLY_DEPTH } from './map';

const author = (handle: string, displayName?: string) => ({
  did: `did:plc:${handle}`,
  handle,
  displayName,
});

function post(
  uri: string,
  text: string,
  extra: Partial<AppBskyFeedDefs.PostView> = {},
): AppBskyFeedDefs.PostView {
  return {
    uri,
    cid: `cid-${uri}`,
    author: author('orla.codes', 'Orla Byrne'),
    record: { text, createdAt: '2026-08-01T09:00:00.000Z' },
    indexedAt: '2026-08-01T09:00:01.000Z',
    ...extra,
  } as AppBskyFeedDefs.PostView;
}

const feedItem = (p: AppBskyFeedDefs.PostView) => ({ post: p }) as AppBskyFeedDefs.FeedViewPost;

const threadNode = (
  p: AppBskyFeedDefs.PostView,
  replies: unknown[] = [],
): AppBskyFeedDefs.ThreadViewPost =>
  ({ $type: 'app.bsky.feed.defs#threadViewPost', post: p, replies }) as AppBskyFeedDefs.ThreadViewPost;

describe('mapPost', () => {
  it('carries the text, author and reply count', () => {
    const card = mapPost(post('at://a', 'the fog did this to the bridge', { replyCount: 4 }));
    expect(card.text).toBe('the fog did this to the bridge');
    expect(card.author.handle).toBe('@orla.codes');
    expect(card.author.displayName).toBe('Orla Byrne');
    expect(card.replyCount).toBe(4);
  });

  it('NEVER carries like or repost counts', () => {
    // The load-bearing assertion in this file. Live, unbounded counts violate
    // "paper doesn't update live", and dropping them at the mapper is what
    // makes it impossible to render them by accident downstream.
    const card = mapPost(
      post('at://a', 'x', { likeCount: 9001, repostCount: 400, quoteCount: 12 }),
    );
    expect(card).not.toHaveProperty('likeCount');
    expect(card).not.toHaveProperty('repostCount');
    expect(card).not.toHaveProperty('quoteCount');
    expect(JSON.stringify(card)).not.toContain('9001');
  });

  it('derives a monogram, preferring display name', () => {
    expect(mapPost(post('at://a', 'x')).author.initial).toBe('O');
    const noName = post('at://b', 'x', { author: author('wren.hex') });
    expect(mapPost(noName).author.initial).toBe('W');
  });

  it('handles an astral-plane first character without splitting it', () => {
    const emoji = post('at://c', 'x', { author: author('zzz', '🌙 moonlit') });
    expect(mapPost(emoji).author.initial).toBe('🌙');
  });

  it('falls back to indexedAt when the record has no createdAt', () => {
    const undated = post('at://d', 'x', { record: { text: 'x' } });
    expect(mapPost(undated).createdAt).toBe('2026-08-01T09:00:01.000Z');
  });

  it('defaults reply count to zero rather than undefined', () => {
    expect(mapPost(post('at://e', 'x')).replyCount).toBe(0);
  });

  it('extracts the first image and its aspect ratio', () => {
    const withImage = post('at://f', 'x', {
      embed: {
        $type: 'app.bsky.embed.images#view',
        images: [
          { fullsize: 'https://cdn/1.jpg', thumb: 't', alt: 'a bridge', aspectRatio: { width: 3, height: 2 } },
        ],
      },
    } as unknown as Partial<AppBskyFeedDefs.PostView>);
    const card = mapPost(withImage);
    expect(card.image?.src).toBe('https://cdn/1.jpg');
    expect(card.image?.alt).toBe('a bridge');
    expect(card.image?.aspectRatio).toBeCloseTo(1.5);
  });

  it('ignores embeds that are not images', () => {
    const video = post('at://g', 'x', {
      embed: { $type: 'app.bsky.embed.video#view', playlist: 'p' },
    } as unknown as Partial<AppBskyFeedDefs.PostView>);
    expect(mapPost(video).image).toBeUndefined();
  });
});

describe('mapFeed', () => {
  it('deduplicates — aggregated feeds repeat, and one sheet cannot appear twice', () => {
    const cards = mapFeed([
      feedItem(post('at://a', 'first')),
      feedItem(post('at://a', 'first')),
      feedItem(post('at://b', 'second')),
    ]);
    expect(cards.map((c) => c.uri)).toEqual(['at://a', 'at://b']);
  });

  it('drops cards with neither words nor a picture', () => {
    expect(mapFeed([feedItem(post('at://a', ''))])).toHaveLength(0);
  });

  it('survives an empty feed', () => {
    expect(mapFeed([])).toEqual([]);
  });
});

describe('mapThread', () => {
  it('flattens depth-first with depth recorded', () => {
    const thread = threadNode(post('at://root', 'root', { replyCount: 2 }), [
      threadNode(post('at://r1', 'first reply'), [threadNode(post('at://r1a', 'nested'))]),
      threadNode(post('at://r2', 'second reply')),
    ]);

    const mapped = mapThread(thread);
    expect(mapped?.root.uri).toBe('at://root');
    expect(mapped?.replies.map((r) => [r.uri, r.depth])).toEqual([
      ['at://r1', 1],
      ['at://r1a', 2],
      ['at://r2', 1],
    ]);
  });

  it('clamps nesting so a column cannot become its own infinite scroll', () => {
    let node = threadNode(post('at://deep-9', 'deepest'));
    for (let i = 8; i >= 1; i--) node = threadNode(post(`at://deep-${i}`, `level ${i}`), [node]);
    const thread = threadNode(post('at://root', 'root'), [node]);

    const mapped = mapThread(thread);
    const depths = mapped!.replies.map((r) => r.depth);
    expect(Math.max(...depths)).toBeLessThanOrEqual(MAX_REPLY_DEPTH);
  });

  it('skips blocked and not-found nodes without losing their siblings', () => {
    const thread = threadNode(post('at://root', 'root'), [
      { $type: 'app.bsky.feed.defs#blockedPost', uri: 'at://blocked' },
      threadNode(post('at://ok', 'still here')),
      { $type: 'app.bsky.feed.defs#notFoundPost', uri: 'at://gone' },
    ]);

    const mapped = mapThread(thread);
    expect(mapped?.replies.map((r) => r.uri)).toEqual(['at://ok']);
  });

  it('returns null for a thread that is not a thread view', () => {
    expect(mapThread({ $type: 'app.bsky.feed.defs#notFoundPost' })).toBeNull();
    expect(mapThread(undefined)).toBeNull();
  });

  it('handles a root with no replies', () => {
    const mapped = mapThread(threadNode(post('at://lonely', 'no replies')));
    expect(mapped?.replies).toEqual([]);
    expect(mapped?.loaded).toBe(true);
  });
});
