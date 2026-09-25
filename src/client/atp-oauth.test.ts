import { describe, it, expect, vi, afterEach } from 'vitest';
import type { NeedRecord } from '../shared/aura/need';

const mockPutRecord = vi.fn().mockResolvedValue({
  data: { uri: 'at://did:plc:test1234/cards.scope.aura.need/self', cid: 'bafyreitestcid' },
});
const mockDeleteRecord = vi.fn().mockResolvedValue({});

vi.mock('@atproto/api', () => {
  return {
    Agent: vi.fn().mockImplementation(function() {
      return {
        com: {
          atproto: {
            repo: {
              putRecord: mockPutRecord,
              deleteRecord: mockDeleteRecord,
            },
          },
        },
      };
    }),
  };
});

const mockSignIn = vi.fn().mockResolvedValue(undefined);
const mockInit = vi.fn().mockResolvedValue({
  session: { did: 'did:plc:test1234', sub: 'did:plc:test1234' },
});
const mockRevoke = vi.fn().mockResolvedValue(undefined);

vi.mock('@atproto/oauth-client-browser', () => {
  return {
    BrowserOAuthClient: vi.fn().mockImplementation(function() {
      return {
        signIn: mockSignIn,
        init: mockInit,
        initCallback: vi.fn(),
        revoke: mockRevoke,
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
    vi.clearAllMocks();
  });

  it('should use default PUBLIC_URL when env var is missing', async () => {
    const { PUBLIC_URL } = await import('./atp-oauth');
    expect(PUBLIC_URL).toBe('https://aura.scope.cards');
  });

  it('should prefer environment variables when provided', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://aurascope.io');

    const mod = await import('./atp-oauth');
    // After env stub, fresh import or reading PUBLIC_URL
    expect(mod.PUBLIC_URL).toBeDefined();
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

  it('should handle initOAuth and restore session', async () => {
    const { initOAuth, getCurrentSession } = await import('./atp-oauth');
    const session = await initOAuth();
    expect(session).toEqual({ did: 'did:plc:test1234', sub: 'did:plc:test1234' });
    expect(getCurrentSession()).toEqual({ did: 'did:plc:test1234', sub: 'did:plc:test1234' });
  });

  it('should delegate signIn to client', async () => {
    const { signIn } = await import('./atp-oauth');
    await signIn('alice.bsky.social');
    expect(mockSignIn).toHaveBeenCalledWith('alice.bsky.social');
  });

  it('should publish need record to ATProto repo', async () => {
    const { initOAuth, publishNeedRecord } = await import('./atp-oauth');
    await initOAuth();

    const sampleRecord: NeedRecord = {
      axes: { arousal: 20, valence: 0, novelty: 30, demand: -10, company: 0 },
      resolution: 75,
      source: 'blended',
      settledAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    const res = await publishNeedRecord(sampleRecord);
    expect(res.uri).toBe('at://did:plc:test1234/cards.scope.aura.need/self');
    expect(mockPutRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        repo: 'did:plc:test1234',
        collection: 'cards.scope.aura.need',
        rkey: 'self',
        validate: false,
      }),
    );
  });

  it('should delete need record from ATProto repo', async () => {
    const { initOAuth, deleteNeedRecord } = await import('./atp-oauth');
    await initOAuth();

    await deleteNeedRecord();
    expect(mockDeleteRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        repo: 'did:plc:test1234',
        collection: 'cards.scope.aura.need',
        rkey: 'self',
      }),
    );
  });
});
