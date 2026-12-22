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
