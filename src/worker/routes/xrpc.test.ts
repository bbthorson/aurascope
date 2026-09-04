import { describe, it, expect, vi, afterEach } from 'vitest';
import app from '../index';
import { FEED_CAP } from './xrpc';

/**
 * The feed generator, tested at the fetch boundary against lexicon-shaped
 * fixtures — every ATProto host is blocked here, as in `img.test.ts`.
 *
 * The account is invented, and the need records below are fixtures rather than
 * anyone's published request.
 */

const env = {
  ASSETS: { fetch: async () => new Response('spa') },
  SERVICE_DID: 'did:web:aura.scope.cards',
  PUBLIC_URL: 'https://aura.scope.cards',
} as unknown as Parameters<typeof app.fetch>[1];

const DID = 'did:plc:wren';
const PDS = 'https://pds.example';
const DAY = 24 * 60 * 60 * 1000;

const MOON_URI = 'at://did:plc:someone/app.bsky.feed.post/moon';
const MARS_URI = 'at://did:plc:someone/app.bsky.feed.post/mars';

/**
 * A service JWT as a PDS sends it. Only the `iss` claim is read, and nothing is
 * authorised on the strength of it — see `requesterDid`.
 */
function serviceJwt(iss: string): string {
  const b64 = (o: unknown) =>
    btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${b64({ alg: 'ES256K' })}.${b64({ iss })}.sig`;
}

/** Two posts the regex classifier puts on opposite ends of the arousal axis. */
const sourcePosts = [
  { post: { uri: MARS_URI, record: { text: 'another fight about the same protest again' } } },
  { post: { uri: MOON_URI, record: { text: 'feeling cozy and slow this evening' } } },
];

const need = (axes: Record<string, number>, expiresAt: string) => ({
  axes,
  resolution: 30,
  source: 'observed',
  figure: 'Waning Mars',
  settledAt: new Date(Date.now() - DAY).toISOString(),
  expiresAt,
});

const CALM = { arousal: -100, valence: 0, novelty: 0, demand: -100, company: 0 };

function network(options: {
  record?: unknown;
  feed?: unknown[];
  cursor?: string;
} = {}) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (input: Request | string | URL) => {
    const href = input instanceof Request ? input.url : String(input);
    calls.push(href);
    const url = new URL(href);

    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

    if (url.hostname === 'plc.directory') {
      return json({
        service: [
          { id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: PDS },
        ],
      });
    }
    if (url.origin === PDS && url.pathname.endsWith('com.atproto.repo.getRecord')) {
      return options.record
        ? json({ uri: `at://${DID}/cards.scope.aura.need/self`, value: options.record })
        : json({ error: 'RecordNotFound' }, 400);
    }
    if (url.pathname.endsWith('app.bsky.feed.getFeed')) {
      return json({ feed: options.feed ?? sourcePosts, cursor: options.cursor });
    }
    return json({ error: 'NotFound' }, 404);
  });
  return calls;
}

const skeleton = (path: string, auth?: string) =>
  app.fetch(
    new Request(`https://aura.scope.cards${path}`, {
      headers: auth ? { authorization: `Bearer ${auth}` } : {},
    }),
    env,
  );

const myAura = (query = '') =>
  `/xrpc/app.bsky.feed.getFeedSkeleton?feed=at://did:web:aura.scope.cards/app.bsky.feed.generator/my-aura${query}`;

type Skeleton = { feed: { post: string }[]; cursor?: string };

afterEach(() => vi.unstubAllGlobals());

describe('my-aura, joined from cards.scope.aura.need', () => {
  it('ranks by the request: a need for calm and rest puts the Moon post first', async () => {
    // The join is the documented table in src/shared/aura/supply-demand.ts. The
    // two vocabularies stay separate — the need is five axes, the classifier
    // still speaks planets, and this is where they meet.
    network({ record: need(CALM, new Date(Date.now() + DAY).toISOString()) });

    const body = (await (await skeleton(myAura(), serviceJwt(DID))).json()) as Skeleton;
    expect(body.feed.map((f) => f.post)).toEqual([MOON_URI, MARS_URI]);
  });

  it('treats an EXPIRED need as absent, which visibly changes the ranking', async () => {
    // Same record, same posts, expiry moved into the past. A stale need is
    // misinformation, so the feed falls back to the unfiltered ordering rather
    // than ranking against a request the person may no longer be making.
    network({ record: need(CALM, new Date(Date.now() - DAY).toISOString()) });

    const body = (await (await skeleton(myAura(), serviceJwt(DID))).json()) as Skeleton;
    expect(body.feed.map((f) => f.post)).toEqual([MARS_URI, MOON_URI]);
  });

  it('does not go looking in a repo when the caller is anonymous', async () => {
    const calls = network({ record: need(CALM, new Date(Date.now() + DAY).toISOString()) });
    const res = await skeleton(myAura());
    expect(res.status).toBe(200);
    expect(calls.some((c) => c.includes('getRecord'))).toBe(false);
  });

  it('still serves the sign feeds from their fixed vectors', async () => {
    network();
    const res = await skeleton(
      '/xrpc/app.bsky.feed.getFeedSkeleton?feed=at://did:web:aura.scope.cards/app.bsky.feed.generator/cancer',
    );
    expect(res.status).toBe(200);
    expect(((await res.json()) as Skeleton).feed.length).toBeGreaterThan(0);
  });
});

describe('the column ends', () => {
  // onboarding.md principle 4 and feeds.md: a column is a feed AND it
  // terminates. Dropping the cursor is the only lever we have inside someone
  // else's client.
  const many = Array.from({ length: 60 }, (_, i) => ({
    post: {
      uri: `at://did:plc:someone/app.bsky.feed.post/${i}`,
      record: { text: 'another fight about the same protest again' },
    },
  }));

  it('paginates while there is room left under the cap', async () => {
    network({ feed: many, cursor: 'upstream' });
    const body = (await (await skeleton(myAura('&limit=30'))).json()) as Skeleton;
    expect(body.feed).toHaveLength(30);
    expect(body.cursor).toMatch(/^30\|/);
  });

  it('serves the last of the reading and then offers no way onward', async () => {
    network({ feed: many, cursor: 'upstream' });
    const body = (await (
      await skeleton(myAura(`&limit=30&cursor=${encodeURIComponent(`${FEED_CAP - 5}|0:upstream`)}`))
    ).json()) as Skeleton;

    expect(body.feed).toHaveLength(5);
    expect(body.cursor).toBeUndefined();
  });

  it('is over at the cap, however the client asks', async () => {
    network({ feed: many, cursor: 'upstream' });
    const body = (await (
      await skeleton(myAura(`&limit=30&cursor=${encodeURIComponent(`${FEED_CAP}|0:upstream`)}`))
    ).json()) as Skeleton;

    expect(body.feed).toEqual([]);
    expect(body.cursor).toBeUndefined();
  });

  it('accepts a cursor issued before the cap existed', async () => {
    network({ feed: many, cursor: 'upstream' });
    const body = (await (await skeleton(myAura('&limit=30&cursor=0%3Aupstream'))).json()) as Skeleton;
    expect(body.feed).toHaveLength(30);
  });
});
