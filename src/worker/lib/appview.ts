/**
 * The public appview, over plain fetch.
 *
 * Deliberately not `@atproto/api`: the SDK is ~2MB in the worker bundle for what
 * are two unauthenticated GETs (docs/rebuild.md, and the same note is on
 * `feed-builder.ts`). Its *types* remain the source of truth for the shapes;
 * only the runtime is hand-rolled.
 *
 * Everything here is public data read on someone's behalf. Nothing is stored.
 */

const PUBLIC_APPVIEW = 'https://public.api.bsky.app';

/** Recent posts read for one reading. One request, not a crawl. */
export const AUTHOR_FEED_LIMIT = 100;

/** An atproto handle: dotted, at least two labels, no scheme, no path. */
const HANDLE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i;

/** did:plc and did:web only — the two we can resolve (see `resolvePds`). */
const DID = /^did:(plc|web):[a-zA-Z0-9._:%-]{1,240}$/;

/** Normalise what someone typed. Returns null rather than guessing. */
export function parseActor(raw: string): { did?: string; handle?: string } | null {
  const value = raw.trim().replace(/^@/, '').replace(/\.$/, '');
  if (value.length === 0 || value.length > 253) return null;
  if (value.startsWith('did:')) return DID.test(value) ? { did: value } : null;
  return HANDLE.test(value) ? { handle: value.toLowerCase() } : null;
}

async function getJson<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const url = new URL(`/xrpc/${path}`, PUBLIC_APPVIEW);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * handle → DID. The first half of the OAuth flow, which is why onboarding can
 * ask for one field and have it be both the hook and the sign-in
 * (docs/onboarding.md principle 2).
 */
export async function resolveHandle(handle: string): Promise<string | null> {
  const body = await getJson<{ did?: string }>('com.atproto.identity.resolveHandle', { handle });
  const did = body?.did;
  return typeof did === 'string' && DID.test(did) ? did : null;
}

type FeedItem = {
  post?: {
    uri?: string;
    author?: { did?: string; handle?: string };
    record?: { text?: string; createdAt?: string };
  };
  /** Present on reposts. The text is not this account's, so it is dropped. */
  reason?: unknown;
};

export type AuthoredPost = { text: string; createdAt: string };

/**
 * An account's own recent posts, oldest handling left to the caller.
 *
 * Reposts are dropped: a repost's text was written by someone else, and reading
 * it as this account's output would put words in their mouth. Replies are kept
 * — they are still this person writing.
 */
export async function getAuthorPosts(
  did: string,
): Promise<{ posts: AuthoredPost[]; handle?: string } | null> {
  const body = await getJson<{ feed?: FeedItem[] }>('app.bsky.feed.getAuthorFeed', {
    actor: did,
    limit: String(AUTHOR_FEED_LIMIT),
    filter: 'posts_with_replies',
  });
  if (!body || !Array.isArray(body.feed)) return null;

  const posts: AuthoredPost[] = [];
  let handle: string | undefined;

  for (const item of body.feed) {
    const post = item.post;
    if (!post || item.reason) continue;
    if (post.author?.did !== did) continue;
    if (!handle && typeof post.author?.handle === 'string') handle = post.author.handle;

    const text = post.record?.text;
    const createdAt = post.record?.createdAt;
    if (typeof text === 'string' && typeof createdAt === 'string') {
      posts.push({ text, createdAt });
    }
  }

  return { posts, handle };
}
