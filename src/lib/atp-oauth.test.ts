import { describe, it, expect, vi, afterEach } from 'vitest';

describe('ATP OAuth Configuration Logic', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('should use default values when environment variables are missing', async () => {
    const { CLIENT_ID, REDIRECT_URI, PUBLIC_URL } = await import('./atp-oauth');
    expect(PUBLIC_URL).toBe('http://localhost:3000');
    expect(CLIENT_ID).toBe('http://localhost:3000/client-metadata.json');
    expect(REDIRECT_URI).toBe('http://localhost:3000/oauth/callback');
  });

  it('should prefer environment variables when provided', async () => {
    vi.stubEnv('NEXT_PUBLIC_URL', 'https://aurascope.io');
    vi.stubEnv('NEXT_PUBLIC_OAUTH_CLIENT_ID', 'https://aurascope.io/meta.json');
    
    // We need to re-import or use a fresh copy because of how ES modules work.
    // In Vitest, we might need to use dynamic import after stubbing.
    const { CLIENT_ID, REDIRECT_URI, PUBLIC_URL } = await import(`./atp-oauth?t=${Date.now()}`);
    
    expect(PUBLIC_URL).toBe('https://aurascope.io');
    expect(CLIENT_ID).toBe('https://aurascope.io/meta.json');
    expect(CLIENT_ID).toBeDefined();
    expect(REDIRECT_URI).toBeDefined();
  });

  it('should export createOAuthClient', async () => {
    // @ts-ignore
    const { createOAuthClient } = await import('./atp-oauth');
    expect(createOAuthClient).toBeTypeOf('function');
  });
});
