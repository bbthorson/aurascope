import { createBlueskyAuth, d1Store, type BlueskyAuth } from '@bbthorson/atproto-cf-auth/server';
import type { Env } from './index';

let auth: BlueskyAuth | undefined;

/**
 * Sign-in lives on the worker: `/auth/login`, `/auth/callback`, `/auth/logout`,
 * `/auth/session` and `/auth/client-metadata.json`. The browser holds only an
 * opaque session cookie; tokens and DPoP keys stay sealed in D1.
 *
 * `transition:generic` is what lets the worker write the person's `need` record
 * to their repo — and only when they press the button (see routes/need.ts).
 */
export const getAuth = (env: Env): BlueskyAuth =>
  (auth ??= createBlueskyAuth({
    appName: 'Aurascope',
    store: d1Store(env.DB),
    secret: env.SESSION_SECRET,
    scope: 'atproto transition:generic',
    redirectTo: '/read',
    metadata: {
      logo_uri: `${env.PUBLIC_URL}/icon-192x192.png`,
      tos_uri: `${env.PUBLIC_URL}/privacy`,
      policy_uri: `${env.PUBLIC_URL}/privacy`,
    },
  }));
