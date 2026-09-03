import { Hono } from 'hono';
import type { Env } from '../index';
import { buildFeedSkeleton } from '../../shared/feed-builder';
import { ZODIAC_VECTORS, DEFAULT_VECTOR, ALL_FEED_IDS } from '../../shared/zodiac-vectors';
import { readVibeVectorPublic } from '../lib/repo';
import type { VibeVector } from '../../shared/types';

export const xrpc = new Hono<{ Bindings: Env }>();

/**
 * The requesting user's DID, from the `iss` claim of the service JWT the PDS
 * sends. We do not verify the signature: the PDS already did, and we are only
 * using the DID to pick a vector. Nothing is authorised on the strength of it.
 */
function requesterDid(auth: string | undefined): string | null {
  if (!auth?.startsWith('Bearer ')) return null;
  try {
    const payload = auth.slice(7).split('.')[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '='));
    return (JSON.parse(json) as { iss?: string }).iss ?? null;
  } catch {
    return null;
  }
}

xrpc.get('/app.bsky.feed.describeFeedGenerator', (c) =>
  c.json({
    did: c.env.SERVICE_DID,
    feeds: ALL_FEED_IDS.map((id) => ({
      uri: `at://${c.env.SERVICE_DID}/app.bsky.feed.generator/${id}`,
    })),
  }),
);

xrpc.get('/app.bsky.feed.getFeedSkeleton', async (c) => {
  const feed = c.req.query('feed');
  if (!feed) {
    return c.json({ error: 'BadRequest', message: 'Missing feed parameter' }, 400);
  }

  const feedId = feed.split('/').pop();
  if (!feedId || !ALL_FEED_IDS.includes(feedId)) {
    return c.json({ error: 'UnknownFeed', message: `Unknown feed: ${feedId}` }, 400);
  }

  const limit = Math.min(Number(c.req.query('limit')) || 30, 50);
  const cursor = c.req.query('cursor') || undefined;

  let vector: VibeVector = ZODIAC_VECTORS[feedId] ?? DEFAULT_VECTOR;

  // The personalised feed reads the caller's own record out of their repo.
  if (feedId === 'my-aura') {
    const did = requesterDid(c.req.header('authorization'));
    vector = (did && (await readVibeVectorPublic(did))) || DEFAULT_VECTOR;
  }

  try {
    const skeleton = await buildFeedSkeleton(vector, limit, cursor);
    return c.json(skeleton);
  } catch (err) {
    console.error('getFeedSkeleton failed', err);
    return c.json({ error: 'InternalServerError', message: 'Could not build feed' }, 500);
  }
});
