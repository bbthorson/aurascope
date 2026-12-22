import { describe, it, expect } from 'vitest';
import app from './index';

const env = {
  ASSETS: { fetch: async () => new Response('spa') },
  PUBLIC_URL: 'https://aura.scope.cards',
  DB: {},
  SESSION_SECRET: 'x'.repeat(40),
} as unknown as Parameters<typeof app.fetch>[1];

const req = (path: string) => new Request(`https://aura.scope.cards${path}`);

describe('worker routes', () => {
  it('sets a content security policy', async () => {
    const res = await app.fetch(req('/healthz'), env);
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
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
