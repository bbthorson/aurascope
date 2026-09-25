/**
 * @fileoverview AT Protocol OAuth Configuration and Client Initialization
 */
import { BrowserOAuthClient, type OAuthSession } from '@atproto/oauth-client-browser';
import { Agent } from '@atproto/api';
import type { NeedRecord } from '../shared/aura/need';

export const PUBLIC_URL = import.meta.env.VITE_PUBLIC_URL || 'https://aura.scope.cards';

const CLIENT_ID = `${PUBLIC_URL}/client-metadata.json`;
const REDIRECT_URI = `${PUBLIC_URL}/oauth/callback`;

let oauthClient: BrowserOAuthClient | null = null;
let currentSession: OAuthSession | null = null;

export const getOAuthClient = async (): Promise<BrowserOAuthClient> => {
  if (!oauthClient) {
    oauthClient = new BrowserOAuthClient({
      clientMetadata: {
        client_id: CLIENT_ID,
        client_name: 'Aurascope',
        client_uri: PUBLIC_URL,
        logo_uri: `${PUBLIC_URL}/icon-192x192.png`,
        tos_uri: `${PUBLIC_URL}/privacy`,
        policy_uri: `${PUBLIC_URL}/privacy`,
        redirect_uris: [REDIRECT_URI],
        scope: 'atproto transition:generic',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        application_type: 'web',
        dpop_bound_access_tokens: true,
      },
      handleResolver: 'https://bsky.social',
    });
  }
  return oauthClient;
};

/**
 * Initializes OAuth client, restoring any active session from IndexedDB or
 * processing the redirect callback if returning from an authorization server.
 */
export const initOAuth = async (): Promise<OAuthSession | null> => {
  try {
    const client = await getOAuthClient();
    const res = await client.init();
    if (res?.session) {
      currentSession = res.session;
      return res.session;
    }
  } catch (err) {
    console.error('Failed to init ATProto OAuth session:', err);
  }
  return null;
};

export const getCurrentSession = (): OAuthSession | null => currentSession;

export const signIn = async (handle: string): Promise<void> => {
  const client = await getOAuthClient();
  await client.signIn(handle);
};

export const signOut = async (): Promise<void> => {
  if (currentSession) {
    const client = await getOAuthClient();
    await client.revoke(currentSession.sub);
    currentSession = null;
  }
};

export interface PublishedRecordMeta {
  uri: string;
  cid: string;
}

/**
 * Publishes the sovereign `cards.scope.aura.need` record directly to the user's
 * repository under rkey 'self'.
 */
export const publishNeedRecord = async (
  record: NeedRecord,
  session?: OAuthSession | null,
): Promise<PublishedRecordMeta> => {
  const activeSession = session ?? currentSession;
  if (!activeSession) {
    throw new Error('No active Bluesky OAuth session available to publish need record.');
  }

  const agent = new Agent(activeSession);
  const response = await agent.com.atproto.repo.putRecord({
    repo: activeSession.did,
    collection: 'cards.scope.aura.need',
    rkey: 'self',
    validate: false,
    record: {
      $type: 'cards.scope.aura.need',
      ...record,
    },
  });

  return {
    uri: response.data.uri,
    cid: response.data.cid,
  };
};

/**
 * Deletes the `cards.scope.aura.need/self` record from the user's repo.
 */
export const deleteNeedRecord = async (session?: OAuthSession | null): Promise<void> => {
  const activeSession = session ?? currentSession;
  if (!activeSession) {
    throw new Error('No active Bluesky OAuth session available to delete need record.');
  }

  const agent = new Agent(activeSession);
  await agent.com.atproto.repo.deleteRecord({
    repo: activeSession.did,
    collection: 'cards.scope.aura.need',
    rkey: 'self',
  });
};

