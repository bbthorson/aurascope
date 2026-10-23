/**
 * The posts in front of the signed-in person, from the public appview.
 *
 * What it reads: who this person follows, then those accounts' recent posts.
 * That is the nearest public stand-in for a timeline, and it is what they were
 * offered, not what they saw. The DID comes from the verified session, never
 * from anything typed, so this can only ever read the signed-in person's own
 * surroundings (docs/model.md, "Inputs"). Posts are read in the browser and
 * scored there; nothing is sent to our worker and nothing is stored.
 *
 * Every request is public and unauthenticated, so any one of them may fail:
 * a follow whose feed will not load is skipped, and only a failure to learn
 * who is followed at all is an error.
 */

import type { FeedPost } from '../../shared/aura/consumption';

const APPVIEW = 'https://public.api.bsky.app/xrpc';

export type FeedFailure = 'network' | 'upstream' | 'nofollows';

export class FeedError extends Error {
  constructor(
    message: string,
    readonly kind: FeedFailure,
  ) {
    super(message);
    this.name = 'FeedError';
  }
}

const LINES: Record<FeedFailure, string> = {
  network: 'Could not reach Bluesky.',
  upstream: 'Bluesky would not say who you follow, so there is nothing to read yet.',
  nofollows: 'You do not follow anyone yet, so there is no feed to read.',
};

export type FeedOptions = {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  /** How many followed accounts to read. */
  maxFollows?: number;
  /** How many days back to read. */
  days?: number;
  /** Pages of 50 posts per account. */
  pages?: number;
  concurrency?: number;
  now?: Date;
};

export type FollowsFeed = { posts: FeedPost[]; accounts: number };

type Follows = { follows?: { did?: string }[] };
type AuthorFeed = {
  cursor?: string;
  feed?: { post?: { record?: { text?: string; createdAt?: string }; indexedAt?: string }; reason?: unknown }[];
};

async function getJson<T>(doFetch: typeof fetch, path: string, params: Record<string, string>, signal?: AbortSignal) {
  const url = new URL(`${APPVIEW}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await doFetch(url, { headers: { accept: 'application/json' }, signal });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}

export async function fetchFollowsFeed(did: string, options: FeedOptions = {}): Promise<FollowsFeed> {
  const doFetch = options.fetchImpl ?? fetch;
  const { signal } = options;
  const maxFollows = options.maxFollows ?? 20;
  const pages = options.pages ?? 2;
  const concurrency = options.concurrency ?? 4;
  const cutoff = (options.now ?? new Date()).getTime() - (options.days ?? 28) * 86_400_000;

  let followed: string[];
  try {
    const body = await getJson<Follows>(doFetch, 'app.bsky.graph.getFollows', { actor: did, limit: '100' }, signal);
    followed = (body.follows ?? []).map((f) => f.did).filter((d): d is string => typeof d === 'string');
  } catch (err) {
    if (signal?.aborted) throw err;
    const message = err instanceof TypeError ? LINES.network : LINES.upstream;
    throw new FeedError(message, err instanceof TypeError ? 'network' : 'upstream');
  }
  if (!followed.length) throw new FeedError(LINES.nofollows, 'nofollows');
  const chosen = followed.slice(0, maxFollows);

  /** One account's recent posts; a failure here is that account's alone. */
  const readAccount = async (actor: string): Promise<FeedPost[]> => {
    const out: FeedPost[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < pages; page++) {
      let body: AuthorFeed;
      try {
        body = await getJson<AuthorFeed>(
          doFetch,
          'app.bsky.feed.getAuthorFeed',
          { actor, limit: '50', filter: 'posts_no_replies', ...(cursor ? { cursor } : {}) },
          signal,
        );
      } catch (err) {
        if (signal?.aborted) throw err;
        break;
      }
      let oldest = Infinity;
      for (const item of body.feed ?? []) {
        // A repost's text is someone else's choice, not this account's voice.
        if (item.reason) continue;
        const text = item.post?.record?.text;
        const createdAt = item.post?.record?.createdAt ?? item.post?.indexedAt;
        if (typeof text !== 'string' || typeof createdAt !== 'string') continue;
        const at = Date.parse(createdAt);
        if (Number.isNaN(at)) continue;
        oldest = Math.min(oldest, at);
        if (at >= cutoff) out.push({ text, createdAt });
      }
      cursor = body.cursor;
      if (!cursor || oldest < cutoff) break;
    }
    return out;
  };

  const posts: FeedPost[] = [];
  let next = 0;
  const worker = async () => {
    while (next < chosen.length) {
      const actor = chosen[next++];
      posts.push(...(await readAccount(actor)));
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, chosen.length) }, worker));
  return { posts, accounts: chosen.length };
}
