import { describe, it, expect } from 'vitest';
import app from '../index';

// getAuth() needs a real D1 only when a request reaches the store; an
// unauthenticated request has no cookie, so it is refused before that.
const env = {
  ASSETS: { fetch: async () => new Response('spa') },
  SERVICE_DID: 'did:web:aura.scope.cards',
  PUBLIC_URL: 'https://aura.scope.cards',
  DB: { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({}), all: async () => ({ results: [] }) }), first: async () => null, run: async () => ({}), all: async () => ({ results: [] }) }) },
  SESSION_SECRET: 'x'.repeat(40),
} as unknown as Parameters<typeof app.fetch>[1];

describe('/api/need', () => {
  it('refuses a write without a session', async () => {
    const res = await app.fetch(
      new Request('https://aura.scope.cards/api/need', { method: 'PUT', body: '{}' }),
      env,
    );
    expect(res.status).toBe(401);
  });

  it('refuses a delete without a session', async () => {
    const res = await app.fetch(new Request('https://aura.scope.cards/api/need', { method: 'DELETE' }), env);
    expect(res.status).toBe(401);
  });
});
