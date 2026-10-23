import { describe, it, expect } from 'vitest';
import app from '../index';
import { normaliseEmail } from './waitlist';
import { LIMIT } from '../lib/rate-limit';

type Statement = { sql: string; args: unknown[] };

const makeEnv = (opts: { failWrites?: boolean; kv?: KVNamespace } = {}) => {
  const statements: Statement[] = [];
  const DB = {
    prepare: (sql: string) => {
      const run = async () => {
        if (opts.failWrites) throw new Error('d1 down');
        return {};
      };
      return {
        run: async () => {
          statements.push({ sql, args: [] });
          return run();
        },
        bind: (...args: unknown[]) => ({
          run: async () => {
            statements.push({ sql, args });
            return run();
          },
        }),
      };
    },
  };
  const env = {
    ASSETS: { fetch: async () => new Response('spa') },
    SERVICE_DID: 'did:web:aura.scope.cards',
    PUBLIC_URL: 'https://aura.scope.cards',
    DB,
    SESSION_SECRET: 'x'.repeat(40),
    RATE_LIMIT: opts.kv,
  } as unknown as Parameters<typeof app.fetch>[1];
  return { env, statements };
};

const post = (env: Parameters<typeof app.fetch>[1], body: unknown, headers: Record<string, string> = {}) =>
  app.fetch(
    new Request('https://aura.scope.cards/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    env,
  );

describe('normaliseEmail', () => {
  it('trims and lower-cases', () => {
    expect(normaliseEmail('  Me@Example.COM ')).toBe('me@example.com');
  });

  it('refuses what is not an address', () => {
    for (const bad of ['', 'no-at-sign', 'a@b', 'a b@c.com', '@c.com', 'a@.com', 42, null, undefined, 'x'.repeat(260) + '@a.com']) {
      expect(normaliseEmail(bad)).toBeNull();
    }
  });
});

describe('POST /api/waitlist', () => {
  it('stores the address and the day, and nothing else', async () => {
    const { env, statements } = makeEnv();
    const res = await post(env, { email: 'Me@Example.com' }, { 'cf-connecting-ip': '203.0.113.9' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const insert = statements.find((s) => s.sql.startsWith('INSERT'))!;
    expect(insert.args[0]).toBe('me@example.com');
    expect(insert.args[1]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(insert.args).toHaveLength(2); // no IP, no handle, no anything
    expect(JSON.stringify(statements)).not.toContain('203.0.113.9');
  });

  it('answers a repeat exactly like a first signup, so it cannot be used to look people up', async () => {
    const { env } = makeEnv();
    const first = await post(env, { email: 'a@b.com' });
    const again = await post(env, { email: 'a@b.com' });
    expect(again.status).toBe(first.status);
    expect(await again.json()).toEqual(await first.json());
  });

  it('refuses a bad address and a body that is not JSON, writing nothing', async () => {
    const { env, statements } = makeEnv();
    expect((await post(env, { email: 'nope' })).status).toBe(400);
    expect((await post(env, 'not json')).status).toBe(400);
    expect((await post(env, { notEmail: 1 })).status).toBe(400);
    expect(statements).toHaveLength(0);
  });

  it('says so, plainly, when it cannot save', async () => {
    const { env } = makeEnv({ failWrites: true });
    const res = await post(env, { email: 'a@b.com' });
    expect(res.status).toBe(503);
    expect(((await res.json()) as { message: string }).message).toMatch(/Could not save/);
  });

  it('is rate limited, and the limit applies before any write', async () => {
    const store = new Map<string, string>();
    const kv = {
      get: async (k: string) => store.get(k) ?? null,
      put: async (k: string, v: string) => void store.set(k, v),
    } as unknown as KVNamespace;
    const { env, statements } = makeEnv({ kv });
    let last: Response | undefined;
    for (let i = 0; i <= LIMIT; i++) last = await post(env, { email: `n${i}@b.com` }, { 'cf-connecting-ip': '198.51.100.1' });
    expect(last!.status).toBe(429);
    expect(last!.headers.get('retry-after')).toBeTruthy();
    expect(statements.filter((s) => s.sql.startsWith('INSERT'))).toHaveLength(LIMIT);
  });

  it('is never cached', async () => {
    const { env } = makeEnv();
    expect((await post(env, { email: 'a@b.com' })).headers.get('cache-control')).toBe('no-store');
  });
});
