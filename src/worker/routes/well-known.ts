import { Hono } from 'hono';
import type { Env } from '../index';

export const wellKnown = new Hono<{ Bindings: Env }>();

/**
 * did:web is derived from the domain, so the feed generator needs no PLC record
 * and no key management — the DNS name is the identity.
 */
wellKnown.get('/.well-known/did.json', (c) => {
  const host = new URL(c.env.PUBLIC_URL).host;
  return c.json({
    '@context': ['https://www.w3.org/ns/did/v1'],
    id: `did:web:${host}`,
    service: [
      {
        id: '#bsky_fg',
        type: 'BskyFeedGenerator',
        serviceEndpoint: `https://${host}`,
      },
    ],
  });
});

/** ATProto OAuth client metadata for the browser client. */
wellKnown.get('/client-metadata.json', (c) => {
  const base = c.env.PUBLIC_URL;
  return c.json({
    client_id: `${base}/client-metadata.json`,
    client_name: 'Aurascope',
    client_uri: base,
    redirect_uris: [`${base}/oauth/callback`],
    scope: 'atproto transition:generic',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    application_type: 'web',
    token_endpoint_auth_method: 'none',
    dpop_bound_access_tokens: true,
  });
});
