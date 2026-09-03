import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('@atproto/oauth-client-browser', () => {
  return {
    BrowserOAuthClient: vi.fn().mockImplementation(function() {
      return {
        signIn: vi.fn(),
        init: vi.fn(),
        initCallback: vi.fn(),
        revoke: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      };
    }),
  };
});

describe('ATP OAuth Configuration Logic', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('should use default PUBLIC_URL when env var is missing', async () => {
    const { PUBLIC_URL } = await import('./atp-oauth');
    expect(PUBLIC_URL).toBe('https://aura.scope.cards');
  });

  it('should prefer environment variables when provided', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://aurascope.io');

    const { PUBLIC_URL } = await import(`./atp-oauth?t=${Date.now()}`);
    expect(PUBLIC_URL).toBe('https://aurascope.io');
  });

  it('should export getOAuthClient', async () => {
    const { getOAuthClient } = await import('./atp-oauth');
    expect(getOAuthClient).toBeTypeOf('function');
  });

  it('should return a BrowserOAuthClient instance', async () => {
    const { getOAuthClient } = await import('./atp-oauth');
    const client = await getOAuthClient();
    expect(client).toBeDefined();
    expect(client.signIn).toBeTypeOf('function');
    expect(client.init).toBeTypeOf('function');
  });

  it('should return the same client on subsequent calls', async () => {
    const { getOAuthClient } = await import('./atp-oauth');
    const client1 = await getOAuthClient();
    const client2 = await getOAuthClient();
    expect(client1).toBe(client2);
  });
});
