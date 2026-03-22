/**
 * @fileoverview AT Protocol OAuth Configuration and Client Initialization
 */
import { BrowserOAuthClient } from '@atproto/oauth-client-browser';

export const PUBLIC_URL = process.env.NEXT_PUBLIC_URL || 'https://aura.scope.cards';

const CLIENT_ID = process.env.NEXT_PUBLIC_OAUTH_CLIENT_ID || `${PUBLIC_URL}/client-metadata.json`;
const REDIRECT_URI = `${PUBLIC_URL}/oauth/callback`;

let oauthClient: BrowserOAuthClient | null = null;

export const getOAuthClient = async () => {
  if (!oauthClient) {
    oauthClient = new BrowserOAuthClient({
      clientMetadata: {
        client_id: CLIENT_ID,
        client_name: 'Aurascopes',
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
