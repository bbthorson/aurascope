import { describe, it, expect } from 'vitest';
import app from './index';

const env = {
  ASSETS: { fetch: async () => new Response('spa') },
  SERVICE_DID: 'did:web:aura.scope.cards',
  PUBLIC_URL: 'https://aura.scope.cards',
  DB: {},
  SESSION_SECRET: 'x'.repeat(40),
} as unknown as Parameters<typeof app.fetch>[1];

const req = (path: string) => new Request(`https://aura.scope.cards${path}`);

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

  it('asks sign-in for identity only, never access to someone’s data', async () => {
    const res = await app.fetch(req('/auth/client-metadata.json'), env);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { scope: string }).scope).toBe('atproto');
  });

  it('opens the front page for the paths the old reader used', async () => {
    for (const path of ['/read', '/table', '/week']) {
      expect(await (await app.fetch(req(path), env)).text()).toBe('spa');
    }
  });
});
