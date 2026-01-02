import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('@atproto/oauth-client-browser', () => {
  return {
    BrowserOAuthClient: vi.fn().mockImplementation(function() {
      return {
        signIn: vi.fn(),
      };
    }),
  };
});

describe('ATP OAuth Configuration Logic', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('should use default values when environment variables are missing', async () => {
    const { CLIENT_ID, REDIRECT_URI, PUBLIC_URL } = await import('./atp-oauth');
    expect(PUBLIC_URL).toBe('https://aura.scope.cards');
    expect(CLIENT_ID).toBe('https://aura.scope.cards/client-metadata.json');
    expect(REDIRECT_URI).toBe('https://aura.scope.cards/oauth/callback');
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

  it('should export signIn', async () => {
    // @ts-ignore
    const { signIn } = await import('./atp-oauth');
    expect(signIn).toBeTypeOf('function');
  });

  it('should call oauthClient.signIn with handle', async () => {
    const { signIn, getOAuthClient } = await import('./atp-oauth');
    const client = await getOAuthClient();
    // @ts-ignore
    const spy = vi.spyOn(client, 'signIn').mockImplementation(async () => ({}));
    
    await signIn('test.bsky.social');
    expect(spy).toHaveBeenCalledWith('test.bsky.social');
  });

  it('should export init', async () => {
    const { init } = await import('./atp-oauth');
    expect(init).toBeTypeOf('function');
  });

  it('should export restore', async () => {
    const { restore } = await import('./atp-oauth');
    expect(restore).toBeTypeOf('function');
  });
});
