/// <reference types="node" />
import { readFileSync } from 'node:fs';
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
  it('lets nothing load from its own answers', async () => {
    const res = await app.fetch(req('/healthz'), env);
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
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

describe('what Cloudflare serves without the worker', () => {
  const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url).pathname, 'utf8');

  it('carries a security policy that allows no inline or outside scripts', () => {
    const headers = read('public/_headers');
    expect(headers).toMatch(/^\/\*$/m);
    const policy = headers.match(/^ {2}Content-Security-Policy: (.+)$/m)?.[1] ?? '';
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("script-src 'self';");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain('unsafe');
  });

  it('leaves sign-in to the worker, so a returning browser is not shown the front page', () => {
    expect(read('wrangler.jsonc')).toMatch(/"run_worker_first": \[[^\]]*"\/auth\/\*"/);
  });
});
