import { describe, it, expect, vi, afterEach } from 'vitest';
import app from '../index';
import { LIMIT } from '../lib/rate-limit';
import { isPlausiblePdsOrigin } from '../lib/repo';

/**
 * The reading endpoint, tested at the fetch boundary.
 *
 * Every ATProto host is blocked in the environment this was built in, so these
 * run against lexicon-shaped fixtures rather than against `public.api.bsky.app`
 * — the same approach as `img.test.ts` and `src/shared/bluesky/map.test.ts`.
 *
 * The accounts are invented. Third-party fixtures may hold raw input, but no
 * file in this repo asserts a computed aura for a named real person:
 * `aura-schema.md` rail 5 makes an aura someone else's to publish, and an
 * expected value in a public repo is a publication.
 */

const env = {
  ASSETS: { fetch: async () => new Response('spa') },
  SERVICE_DID: 'did:web:aura.scope.cards',
  PUBLIC_URL: 'https://aura.scope.cards',
} as unknown as Parameters<typeof app.fetch>[1];

const req = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://aura.scope.cards${path}`, { headers });

const DID = 'did:plc:wren';
const HANDLE = 'wren.hex';
const PDS = 'https://pds.example';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();
const daysAgo = (n: number) => new Date(NOW - n * DAY).toISOString();

const MOON_POST = 'feeling cozy and slow this evening';
const MARS_POST = 'another fight about the same protest again';

/** An `app.bsky.feed.defs#feedViewPost`, trimmed to what the reading touches. */
const feedItem = (text: string, createdAt: string, extra: Record<string, unknown> = {}) => ({
  post: {
    uri: `at://${DID}/app.bsky.feed.post/${Math.random().toString(36).slice(2)}`,
    cid: 'bafy',
    author: { did: DID, handle: HANDLE },
    record: { $type: 'app.bsky.feed.post', text, createdAt },
    indexedAt: createdAt,
  },
  ...extra,
});

/** A season of quiet, then a fortnight of shouting. */
const shiftedFeed = [
  ...Array.from({ length: 10 }, (_, i) => feedItem(MARS_POST, daysAgo(10 - i))),
  ...Array.from({ length: 10 }, (_, i) => feedItem(MOON_POST, daysAgo(60 - i * 2))),
];

type Route = [test: (url: URL) => boolean, body: unknown, status?: number];

function network(...routes: Route[]) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (input: Request | string | URL) => {
    const href = input instanceof Request ? input.url : String(input);
    calls.push(href);
    const url = new URL(href);
    for (const [test, body, status] of routes) {
      if (test(url)) {
        return new Response(JSON.stringify(body), {
          status: status ?? 200,
          headers: { 'content-type': 'application/json' },
        });
      }
    }
    return new Response(JSON.stringify({ error: 'NotFound' }), { status: 404 });
  });
  return calls;
}

const resolves = (handle = HANDLE, did = DID): Route => [
  (u) => u.pathname.endsWith('com.atproto.identity.resolveHandle') &&
    u.searchParams.get('handle') === handle,
  { did },
];

const authorFeed = (feed: unknown[]): Route => [
  (u) => u.pathname.endsWith('app.bsky.feed.getAuthorFeed'),
  { feed },
];

/** did:plc resolution, then the record read off that PDS. */
const repoHolding = (record: unknown | null): Route[] => [
  [
    (u) => u.hostname === 'plc.directory',
    { service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: PDS }] },
  ],
  [
    (u) => u.origin === PDS && u.pathname.endsWith('com.atproto.repo.getRecord'),
    record ? { uri: `at://${DID}/cards.scope.aura.need/self`, value: record } : { error: 'RecordNotFound' },
    record ? 200 : 400,
  ],
];

const reading = (path: string, headers?: Record<string, string>) => app.fetch(req(path, headers), env);

type Body = {
  actor?: { did: string; handle?: string };
  need?: Record<string, unknown> & { axes: Record<string, number>; resolution: number };
  note?: string;
  basis?: Record<string, number>;
  error?: string;
};

afterEach(() => vi.unstubAllGlobals());

describe('GET /api/reading', () => {
  it('resolves a handle to a DID and reads that account’s public posts', async () => {
    const calls = network(resolves(), authorFeed(shiftedFeed), ...repoHolding(null));

    const res = await reading(`/api/reading?actor=@${HANDLE}`);
    const body = (await res.json()) as Body;

    expect(res.status).toBe(200);
    expect(calls.some((c) => c.includes('resolveHandle') && c.includes(HANDLE))).toBe(true);
    expect(body.actor).toEqual({ did: DID, handle: HANDLE });
    expect(body.need).toMatchObject({ $type: 'cards.scope.aura.need', source: 'observed' });
    expect(Object.keys(body.need!.axes).sort()).toEqual([
      'arousal', 'company', 'demand', 'novelty', 'valence',
    ]);
  });

  it('takes a DID directly, without a resolution round trip', async () => {
    const calls = network(authorFeed(shiftedFeed), ...repoHolding(null));
    const res = await reading(`/api/reading?actor=${DID}`);
    expect(res.status).toBe(200);
    expect(calls.some((c) => c.includes('resolveHandle'))).toBe(false);
  });

  it('refuses anything that is not a handle or a DID', async () => {
    network();
    for (const actor of ['', 'not a handle', 'http://wren.hex/x', 'did:key:abc', 'wren']) {
      expect((await reading(`/api/reading?actor=${encodeURIComponent(actor)}`)).status).toBe(400);
    }
    expect((await reading('/api/reading')).status).toBe(400);
  });

  it('says so when the handle does not resolve, rather than reading a stranger', async () => {
    network();
    const res = await reading('/api/reading?actor=nobody.example.com');
    expect(res.status).toBe(404);
  });

  it('reports upstream failure instead of printing a confident empty aura', async () => {
    network(resolves(), ...repoHolding(null));
    const res = await reading(`/api/reading?actor=${HANDLE}`);
    expect(res.status).toBe(502);
    expect(((await res.json()) as Body).error).toBe('UpstreamUnavailable');
  });

  it('prints faintly from a thin repo — resolution is not floored upward', async () => {
    network(resolves(), authorFeed([feedItem(MOON_POST, daysAgo(0))]), ...repoHolding(null));

    const body = (await (await reading(`/api/reading?actor=${HANDLE}`)).json()) as Body;
    expect(body.need!.resolution).toBeLessThan(5);
    expect(body.basis).toMatchObject({ posts: 1, classified: 1 });
  });

  it('carries a figure and a sentence, always', async () => {
    network(resolves(), authorFeed(shiftedFeed), ...repoHolding(null));
    const body = (await (await reading(`/api/reading?actor=${HANDLE}`)).json()) as Body;
    expect(String(body.need!.figure).length).toBeGreaterThan(0);
    expect(String(body.need!.figure).length).toBeLessThanOrEqual(64);
    expect(body.note!.length).toBeGreaterThan(0);
  });

  it('returns the request and never the state', async () => {
    // The affect estimate the axes are derived from is client-local and has no
    // lexicon on purpose (aura-schema.md). Nothing shaped like an AuraState may
    // reach the wire — no tiers, no confidences, no observedAt.
    network(resolves(), authorFeed(shiftedFeed), ...repoHolding(null));
    const raw = await (await reading(`/api/reading?actor=${HANDLE}`)).text();
    for (const forbidden of ['"short"', '"medium"', '"long"', 'observedAt', 'confidence']) {
      expect(raw).not.toContain(forbidden);
    }
  });

  it('stores nothing about the person it read', async () => {
    // No user store, no per-person cache, and no shared cache entry keyed by
    // their handle either — the URL is the handle.
    network(resolves(), authorFeed(shiftedFeed), ...repoHolding(null));
    const res = await reading(`/api/reading?actor=${HANDLE}`);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('is same-origin: no CORS grant, unlike /xrpc', async () => {
    network(resolves(), authorFeed(shiftedFeed), ...repoHolding(null));
    const res = await reading(`/api/reading?actor=${HANDLE}`);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();

    const feedGen = await app.fetch(req('/xrpc/app.bsky.feed.describeFeedGenerator'), env);
    expect(feedGen.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('does not read a repost as this account’s own words', async () => {
    const calls = network(
      resolves(),
      authorFeed([
        ...shiftedFeed,
        feedItem(MARS_POST, daysAgo(0), { reason: { $type: 'app.bsky.feed.defs#reasonRepost' } }),
      ]),
      ...repoHolding(null),
    );
    const body = (await (await reading(`/api/reading?actor=${HANDLE}`)).json()) as Body;
    expect(body.basis!.classified).toBe(shiftedFeed.length);
    expect(calls.length).toBeGreaterThan(0);
  });
});

describe('a published need on the actor’s own repo', () => {
  const declared = {
    axes: { arousal: -70, valence: 0, novelty: 40, demand: 60, company: -20 },
    resolution: 80,
    source: 'declared',
    figure: 'Waxing Saturn',
    settledAt: new Date(NOW - DAY).toISOString(),
    expiresAt: new Date(NOW + DAY).toISOString(),
  };

  it('stands as published, and is never blended back toward what we would have observed', async () => {
    // onboarding.md principle 6, and the rule the lexicon states outright: a
    // declared request "must never be silently corrected toward what was
    // observed". The account's posts are not even fetched.
    const calls = network(resolves(), authorFeed(shiftedFeed), ...repoHolding(declared));

    const body = (await (await reading(`/api/reading?actor=${HANDLE}`)).json()) as Body;

    expect(body.need).toMatchObject({ source: 'declared', resolution: 80 });
    expect(body.need!.axes).toEqual(declared.axes);
    expect(calls.some((c) => c.includes('getAuthorFeed'))).toBe(false);
  });

  it('is treated as ABSENT once it has expired, not as slightly out of date', async () => {
    // The lexicon: "a need past its expiresAt must be treated as absent, not as
    // current." A month-old declared need is misinformation, so the reading
    // falls through to a fresh observation rather than serving it.
    const expired = { ...declared, expiresAt: new Date(NOW - DAY).toISOString() };
    const calls = network(resolves(), authorFeed(shiftedFeed), ...repoHolding(expired));

    const body = (await (await reading(`/api/reading?actor=${HANDLE}`)).json()) as Body;

    expect(body.need!.source).toBe('observed');
    expect(body.need!.axes).not.toEqual(expired.axes);
    expect(calls.some((c) => c.includes('getAuthorFeed'))).toBe(true);
  });

  it('is absent when it carries no expiry at all — freshness we cannot show, we do not claim', async () => {
    const undated = { ...declared, expiresAt: undefined };
    network(resolves(), authorFeed(shiftedFeed), ...repoHolding(undated));
    const body = (await (await reading(`/api/reading?actor=${HANDLE}`)).json()) as Body;
    expect(body.need!.source).toBe('observed');
  });
});

describe('rate limiting', () => {
  function kv() {
    const store = new Map<string, string>();
    return {
      get: async (k: string) => store.get(k) ?? null,
      put: async (k: string, v: string) => void store.set(k, v),
    } as unknown as KVNamespace;
  }

  it('counts by IP, and by nothing else', async () => {
    network(resolves(), authorFeed(shiftedFeed), ...repoHolding(null));
    const limited = { ...env, RATE_LIMIT: kv() } as typeof env;
    const ip = { 'cf-connecting-ip': '203.0.113.7' };

    for (let i = 0; i < LIMIT; i++) {
      expect((await app.fetch(req(`/api/reading?actor=${HANDLE}`, ip), limited)).status).toBe(200);
    }

    const blocked = await app.fetch(req(`/api/reading?actor=${HANDLE}`, ip), limited);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);

    // A different caller is unaffected: the bucket is the IP, not the subject.
    const other = await app.fetch(
      req(`/api/reading?actor=${HANDLE}`, { 'cf-connecting-ip': '198.51.100.4' }),
      limited,
    );
    expect(other.status).toBe(200);
  });

  it('does not key the bucket by who was read', async () => {
    network(resolves(), resolves('orla.codes', 'did:plc:orla'), authorFeed(shiftedFeed), ...repoHolding(null));
    const limited = { ...env, RATE_LIMIT: kv() } as typeof env;
    const ip = { 'cf-connecting-ip': '203.0.113.9' };

    for (let i = 0; i < LIMIT; i++) {
      await app.fetch(req(`/api/reading?actor=${HANDLE}`, ip), limited);
    }
    // Same caller, different subject — still spent.
    const res = await app.fetch(req('/api/reading?actor=orla.codes', ip), limited);
    expect(res.status).toBe(429);
  });
});

describe('the endpoint will not fetch wherever it is pointed', () => {
  // /api/reading takes a DID from an anonymous caller and resolves it, which
  // means two fetch destinations are chosen by whoever made the request: the
  // host of a did:web, and the serviceEndpoint inside the document it returns.
  // That is the hole routes/img.ts keeps an allowlist for, on a path with no
  // allowlist available — a PDS can be on any domain. See isPlausiblePdsOrigin.

  it('refuses the destinations that are never a real PDS', () => {
    for (const bad of [
      'https://169.254.169.254',        // link-local metadata
      'https://127.0.0.1',
      'https://[::1]',
      'https://localhost',
      'https://pds.local',
      'https://box.internal',
      'http://pds.example',             // downgrade
      'https://user:pw@pds.example',    // credentials
      'https://pds.example:8443',       // a PDS is on 443
      'not-a-url',
    ]) {
      expect(isPlausiblePdsOrigin(bad)).toBe(false);
    }
  });

  it('still accepts a PDS anywhere it can legitimately be', () => {
    for (const ok of [
      'https://morel.us-east.host.bsky.network',
      'https://bsky.social',
      'https://pds.someone-elses-domain.example',
    ]) {
      expect(isPlausiblePdsOrigin(ok)).toBe(true);
    }
  });

  it('never reaches an attacker-named did:web host', async () => {
    const calls = network(authorFeed([]));
    await reading('/api/reading?actor=did:web:169.254.169.254');
    expect(calls.some((c) => new URL(c).hostname === '169.254.169.254')).toBe(false);
  });

  it('never follows a serviceEndpoint into somewhere it should not go', async () => {
    const calls = network(
      [
        (u) => u.hostname === 'plc.directory',
        {
          service: [
            {
              id: '#atproto_pds',
              type: 'AtprotoPersonalDataServer',
              serviceEndpoint: 'http://127.0.0.1:8787',
            },
          ],
        },
      ],
      authorFeed(shiftedFeed),
    );

    const res = await reading(`/api/reading?actor=${DID}`);

    expect(calls.some((c) => c.startsWith('http://'))).toBe(false);
    expect(calls.some((c) => c.includes('127.0.0.1'))).toBe(false);
    // And the reading still works — it just reads no published record.
    expect(((await res.json()) as Body).need!.source).toBe('observed');
  });
});
