import { describe, it, expect, vi, afterEach } from 'vitest';
import app from '../index';

const env = {
  ASSETS: { fetch: async () => new Response('spa') },
  SERVICE_DID: 'did:web:aura.scope.cards',
  PUBLIC_URL: 'https://aura.scope.cards',
} as unknown as Parameters<typeof app.fetch>[1];

const req = (path: string) => new Request(`https://aura.scope.cards${path}`);

afterEach(() => vi.unstubAllGlobals());

describe('the image relay', () => {
  it('refuses hosts that are not allowlisted — an open relay is an SSRF hole', async () => {
    for (const url of [
      'https://evil.example/x.png',
      'https://169.254.169.254/latest/meta-data',
      'http://cdn.bsky.app/x.png', // downgrade
    ]) {
      const res = await app.fetch(req(`/img?url=${encodeURIComponent(url)}`), env);
      expect(res.status).toBe(403);
    }
  });

  it('rejects a missing or malformed url', async () => {
    expect((await app.fetch(req('/img'), env)).status).toBe(400);
    expect((await app.fetch(req('/img?url=not-a-url'), env)).status).toBe(400);
  });

  it('refuses an image whose size is not declared', async () => {
    // The bug this guards: Number(null ?? 0) is 0, which passed the ceiling
    // check and then streamed an unbounded body.
    vi.stubGlobal('fetch', async () =>
      new Response('x', { headers: { 'content-type': 'image/png' } }));

    const res = await app.fetch(
      req('/img?url=' + encodeURIComponent('https://cdn.bsky.app/a.png')),
      env,
    );
    expect(res.status).toBe(413);
  });

  it('refuses an image over the ceiling', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response('x', {
        headers: { 'content-type': 'image/png', 'content-length': String(50 * 1024 * 1024) },
      }));

    const res = await app.fetch(
      req('/img?url=' + encodeURIComponent('https://cdn.bsky.app/a.png')),
      env,
    );
    expect(res.status).toBe(413);
  });

  it('refuses a non-image body', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response('<html>', {
        headers: { 'content-type': 'text/html', 'content-length': '6' },
      }));

    const res = await app.fetch(
      req('/img?url=' + encodeURIComponent('https://cdn.bsky.app/a.png')),
      env,
    );
    expect(res.status).toBe(415);
  });

  it('relays a well-formed image', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response('binary', {
        headers: { 'content-type': 'image/jpeg', 'content-length': '6' },
      }));

    const res = await app.fetch(
      req('/img?url=' + encodeURIComponent('https://cdn.bsky.app/a.jpg')),
      env,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/jpeg');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });
});

describe('worker routes', () => {
  it('serves a did:web document naming this origin', async () => {
    const res = await app.fetch(req('/.well-known/did.json'), env);
    const body = (await res.json()) as { id: string; service: { serviceEndpoint: string }[] };
    expect(body.id).toBe('did:web:aura.scope.cards');
    expect(body.service[0].serviceEndpoint).toBe('https://aura.scope.cards');
  });

  it('describes the feed generator', async () => {
    const res = await app.fetch(req('/xrpc/app.bsky.feed.describeFeedGenerator'), env);
    const body = (await res.json()) as { did: string; feeds: { uri: string }[] };
    expect(body.did).toBe('did:web:aura.scope.cards');
    expect(body.feeds.length).toBeGreaterThan(0);
  });

  it('rejects an unknown feed rather than silently serving a default', async () => {
    const res = await app.fetch(
      req('/xrpc/app.bsky.feed.getFeedSkeleton?feed=at://x/app.bsky.feed.generator/nope'),
      env,
    );
    expect(res.status).toBe(400);
  });

  it('sets a content security policy on documents but not on xrpc', async () => {
    const doc = await app.fetch(req('/healthz'), env);
    expect(doc.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(doc.headers.get('x-content-type-options')).toBe('nosniff');

    const rpc = await app.fetch(req('/xrpc/app.bsky.feed.describeFeedGenerator'), env);
    expect(rpc.headers.get('content-security-policy')).toBeNull();
  });
});
