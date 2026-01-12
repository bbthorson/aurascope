/**
 * @fileoverview AT Protocol OAuth Configuration and Client Initialization
 */
import { BrowserOAuthClient, OAuthSession } from '@atproto/oauth-client-browser';

export const PUBLIC_URL = process.env.NEXT_PUBLIC_URL || 'https://aura.scope.cards';

// In Bluesky OAuth, the CLIENT_ID must be the URL where the client metadata is hosted.
export const CLIENT_ID = process.env.NEXT_PUBLIC_OAUTH_CLIENT_ID || `${PUBLIC_URL}/client-metadata.json`;

export const REDIRECT_URI = `${PUBLIC_URL}/oauth/callback`;

export const SCOPE = 'atproto transition:generic';

let oauthClient: BrowserOAuthClient | null = null;

export const createOAuthClient = async () => {
  return new BrowserOAuthClient({
    clientMetadata: {
      client_id: CLIENT_ID,
      client_name: 'Aurascopes',
      client_uri: PUBLIC_URL,
      logo_uri: `${PUBLIC_URL}/icon-192x192.png`,
      tos_uri: `${PUBLIC_URL}/privacy`,
      policy_uri: `${PUBLIC_URL}/privacy`,
      redirect_uris: [REDIRECT_URI],
      scope: SCOPE,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      application_type: 'web',
      dpop_bound_access_tokens: true,
    },
    handleResolver: 'https://bsky.social', // Default resolver
  });
};

export const getOAuthClient = async () => {
  if (!oauthClient) {
    oauthClient = await createOAuthClient();
  }
  return oauthClient;
};

export const signIn = async (handle: string) => {
  const client = await getOAuthClient();
  await client.signIn(handle);
};

export const init = async () => {
  const client = await getOAuthClient();
  return await client.init();
};

export const restore = async (sub: string): Promise<OAuthSession | undefined> => {
  const client = await getOAuthClient();
  return await client.restore(sub);
};

export const signOut = async (sub: string) => {
  const client = await getOAuthClient();
  try {
    // Sentinel: Securely revoke session to prevent unauthorized access
    await client.revoke(sub);
  } catch (err) {
    console.warn('Failed to revoke OAuth session:', err);
    // Continue with local cleanup even if remote revocation fails
  }
};
