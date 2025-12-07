
'use client';

import { OAuthClient } from '@atproto/oauth-client';

export const CLIENT_ID = 'did:plc:ewf7v7wu3ifqnes6h3kyh7n2';

let redirectUrl: string;
let logoUri: string;
if (typeof window !== 'undefined') {
  redirectUrl = `${window.location.origin}/auth/callback`;
  logoUri = `${window.location.origin}/logo.png`;
} else {
  // Dummy values for server-side
  redirectUrl = 'http://localhost:3000/auth/callback';
  logoUri = 'http://localhost:3000/logo.png';
}

export const oauthClient = new OAuthClient({
  pdsUrl: 'https://bsky.social',
  clientMetadata: {
    client_id: CLIENT_ID,
    redirect_uris: [redirectUrl],
    client_name: 'Aurascopes',
    logo_uri: logoUri,
    token_endpoint_auth_method: 'none',
  },
});
