import { Hono } from 'hono';
import type { Env } from '../index';
import { buildFeedSkeleton } from '../../shared/feed-builder';
import { ZODIAC_VECTORS, DEFAULT_VECTOR, ALL_FEED_IDS } from '../../shared/zodiac-vectors';
import { readNeedPublic } from '../lib/repo';
import { needToPlanetWeights, type PlanetWeights } from '../../shared/aura/supply-demand';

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

/**
 * The column ends.
 *
 * `docs/feeds.md` resolves the columns-as-feeds tension by making a feed the
 * *source* of a column rather than an endless well inside it — "a column is a
 * feed AND it terminates" — and `docs/onboarding.md` principle 4 rules out any
 * step of unknown length. A generator that paginates forever is the vertical
 * infinite scroll we deleted, wearing our typography.
 *
 * So the skeleton stops offering a cursor after this many posts, and the
 * Bluesky app renders the end of the feed. This is a product decision taken in
 * the open: a pinned feed that stops is unusual inside that app, and it is also
 * the argument. Flagged rather than buried.
 *
 * The saturation model (`src/shared/aura/saturation.ts`) is the softer version
 * of the same idea and applies inside our own client, where we control the
 * rendering. In someone else's client the only lever we have is the cursor.
 */
export const FEED_CAP = 90;

/**
 * Cursor: `served|inner`, where `served` is how many posts this feed has handed
 * out so far and `inner` is the upstream cursor. A bare cursor with no `served`
 * prefix is read as zero, so cursors issued before the cap existed still work.
 */
function parseCursor(cursor: string | undefined): { served: number; inner?: string } {
  if (!cursor) return { served: 0 };
  const split = cursor.indexOf('|');
  if (split === -1) return { served: 0, inner: cursor };
  const served = Number(cursor.slice(0, split));
  return {
    served: Number.isFinite(served) && served > 0 ? Math.floor(served) : 0,
    inner: cursor.slice(split + 1) || undefined,
  };
}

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
  const { served, inner } = parseCursor(c.req.query('cursor') || undefined);

  const remaining = FEED_CAP - served;
  if (remaining <= 0) {
    // No cursor: the reading is over. The client shows the end of the feed.
    return c.json({ feed: [] });
  }

  let weights: PlanetWeights = ZODIAC_VECTORS[feedId] ?? DEFAULT_VECTOR;

  // The personalised feed is now driven by `cards.scope.aura.need` rather than
  // by the old `vibeVector` record — aura-schema.md open #4, and the last step
  // of onboarding: the request someone published becomes a feed they can pin in
  // the client they already use.
  //
  // The join from the five demand axes to the five planets is the documented
  // table in src/shared/aura/supply-demand.ts. It is the only place the two
  // vocabularies meet, and it is deliberately not a rename of one into the
  // other. `source: declared` needs no special case here: readNeedPublic hands
  // back what the person published, whatever its source, and this ranks against
  // it as it stands.
  //
  // An absent, malformed or EXPIRED need falls back to the neutral vector,
  // which is the unfiltered ordering. A stale need is misinformation, so it is
  // treated as absent rather than as a slightly old preference.
  if (feedId === 'my-aura') {
    const did = requesterDid(c.req.header('authorization'));
    const need = did ? await readNeedPublic(did) : null;
    weights = need ? needToPlanetWeights(need.axes) : DEFAULT_VECTOR;
  }

  try {
    const skeleton = await buildFeedSkeleton(weights, Math.min(limit, remaining), inner);
    const nextServed = served + skeleton.feed.length;
    const cursor =
      skeleton.cursor && nextServed < FEED_CAP ? `${nextServed}|${skeleton.cursor}` : undefined;
    return c.json(cursor ? { feed: skeleton.feed, cursor } : { feed: skeleton.feed });
  } catch (err) {
    console.error('getFeedSkeleton failed', err);
    return c.json({ error: 'InternalServerError', message: 'Could not build feed' }, 500);
  }
});
