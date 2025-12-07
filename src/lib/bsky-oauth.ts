
'use client';

import { OAuthClient } from '@atproto/oauth-client';

const CLIENT_ID = 'did:plc:ewf7v7wu3ifqnes6h3kyh7n2';

let oauthClient: OAuthClient | undefined

export function getOAuthClient() {
  if (oauthClient) return oauthClient

  const redirectUrl = `${window.location.origin}/auth/callback`;
  oauthClient = new OAuthClient({
    pdsUrl: 'https://bsky.social',
    clientMetadata: {
      client_id: CLIENT_ID,
      redirect_uris: [redirectUrl],
      client_name: 'Aurascopes',
      logo_uri: `${window.location.origin}/logo.png`,
      token_endpoint_auth_method: 'none',
    },
  })
  return oauthClient
}
