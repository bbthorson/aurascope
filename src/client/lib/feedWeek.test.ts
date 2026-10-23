import { describe, it, expect } from 'vitest';
import { fetchFollowsFeed, FeedError } from './feedWeek';

const NOW = new Date('2026-10-23T12:00:00Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();

type Route = (url: URL) => { status?: number; body?: unknown } | 'throw';

const fakeFetch = (route: Route) => {
  const calls: string[] = [];
  const impl = (async (input: URL | string) => {
    const url = new URL(String(input));
    calls.push(`${url.pathname.split('/').pop()}?${url.searchParams.get('actor')}${url.searchParams.get('cursor') ? '&c' : ''}`);
    const r = route(url);
    if (r === 'throw') throw new TypeError('offline');
    return { ok: (r.status ?? 200) < 400, status: r.status ?? 200, json: async () => r.body } as Response;
  }) as typeof fetch;
  return { impl, calls };
};

const item = (text: string, createdAt: string, reason?: unknown) => ({ post: { record: { text, createdAt } }, ...(reason ? { reason } : {}) });

describe('fetchFollowsFeed', () => {
  it('reads who is followed, then their posts, from the person\'s own DID', async () => {
    const { impl, calls } = fakeFetch((url) => {
      if (url.pathname.endsWith('getFollows')) return { body: { follows: [{ did: 'did:plc:a' }, { did: 'did:plc:b' }] } };
      return { body: { feed: [item(`post by ${url.searchParams.get('actor')}`, hoursAgo(5))] } };
    });
    const out = await fetchFollowsFeed('did:plc:me', { fetchImpl: impl, now: NOW });
    expect(calls[0]).toBe('app.bsky.graph.getFollows?did:plc:me');
    expect(out.accounts).toBe(2);
    expect(out.posts.map((p) => p.text).sort()).toEqual(['post by did:plc:a', 'post by did:plc:b']);
  });

  it('drops reposts, posts older than the window, and malformed items', async () => {
    const { impl } = fakeFetch((url) => {
      if (url.pathname.endsWith('getFollows')) return { body: { follows: [{ did: 'did:plc:a' }] } };
      return {
        body: {
          feed: [
            item('mine and recent', hoursAgo(5)),
            item('a repost', hoursAgo(5), { $type: 'repost' }),
            item('too old', hoursAgo(24 * 40)),
            { post: { record: { createdAt: hoursAgo(1) } } },
            item('bad date', 'nope'),
          ],
        },
      };
    });
    const out = await fetchFollowsFeed('did:plc:me', { fetchImpl: impl, now: NOW });
    expect(out.posts.map((p) => p.text)).toEqual(['mine and recent']);
  });

  it('pages back only while posts are still inside the window', async () => {
    let pageCalls = 0;
    const { impl } = fakeFetch((url) => {
      if (url.pathname.endsWith('getFollows')) return { body: { follows: [{ did: 'did:plc:a' }] } };
      pageCalls++;
      return url.searchParams.get('cursor')
        ? { body: { feed: [item('older', hoursAgo(24 * 3))], cursor: 'c3' } }
        : { body: { feed: [item('newer', hoursAgo(2))], cursor: 'c2' } };
    });
    const out = await fetchFollowsFeed('did:plc:me', { fetchImpl: impl, now: NOW, pages: 5 });
    expect(out.posts).toHaveLength(5); // one post per page, all inside the window
    expect(pageCalls).toBe(5); // keeps paging while inside the window, up to the cap
  });

  it('stops paging once a page reaches past the window', async () => {
    let pageCalls = 0;
    const { impl } = fakeFetch((url) => {
      if (url.pathname.endsWith('getFollows')) return { body: { follows: [{ did: 'did:plc:a' }] } };
      pageCalls++;
      return { body: { feed: [item('ancient', hoursAgo(24 * 60))], cursor: 'more' } };
    });
    await fetchFollowsFeed('did:plc:me', { fetchImpl: impl, now: NOW, pages: 5 });
    expect(pageCalls).toBe(1);
  });

  it('skips an account that will not load and carries on', async () => {
    const { impl } = fakeFetch((url) => {
      if (url.pathname.endsWith('getFollows')) return { body: { follows: [{ did: 'did:plc:a' }, { did: 'did:plc:b' }] } };
      return url.searchParams.get('actor') === 'did:plc:a' ? { status: 500 } : { body: { feed: [item('b is fine', hoursAgo(1))] } };
    });
    const out = await fetchFollowsFeed('did:plc:me', { fetchImpl: impl, now: NOW });
    expect(out.posts.map((p) => p.text)).toEqual(['b is fine']);
  });

  it('reads no more accounts than asked', async () => {
    const follows = Array.from({ length: 50 }, (_, i) => ({ did: `did:plc:f${i}` }));
    const { impl, calls } = fakeFetch((url) => (url.pathname.endsWith('getFollows') ? { body: { follows } } : { body: { feed: [] } }));
    const out = await fetchFollowsFeed('did:plc:me', { fetchImpl: impl, now: NOW, maxFollows: 7 });
    expect(out.accounts).toBe(7);
    expect(calls.filter((c) => c.startsWith('app.bsky.feed.getAuthorFeed'))).toHaveLength(7);
  });

  it('has a printable line for each way it can fail', async () => {
    const offline = fakeFetch(() => 'throw');
    await expect(fetchFollowsFeed('did:plc:me', { fetchImpl: offline.impl })).rejects.toMatchObject({ kind: 'network' });
    const down = fakeFetch(() => ({ status: 502 }));
    await expect(fetchFollowsFeed('did:plc:me', { fetchImpl: down.impl })).rejects.toMatchObject({ kind: 'upstream' });
    const none = fakeFetch(() => ({ body: { follows: [] } }));
    const err = await fetchFollowsFeed('did:plc:me', { fetchImpl: none.impl }).catch((e) => e);
    expect(err).toBeInstanceOf(FeedError);
    expect(err.kind).toBe('nofollows');
    expect(err.message).toMatch(/do not follow anyone/);
  });
});
