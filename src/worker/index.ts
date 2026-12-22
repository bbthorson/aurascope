import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getAuth } from './auth';
import { wellKnown } from './feeds/well-known';
import { xrpc } from './feeds/xrpc';
import { securityHeaders } from './security';

export type Env = {
  ASSETS: Fetcher;
  SERVICE_DID: string;
  PUBLIC_URL: string;
  /** D1 holding sealed OAuth sessions (`bsky_auth`, created on first use). */
  DB: D1Database;
  /** Worker secret, 32+ random characters: `wrangler secret put SESSION_SECRET`. */
  SESSION_SECRET: string;
};

const app = new Hono<{ Bindings: Env }>();

app.use('*', securityHeaders);

// The feed generator is called by other people's servers, so it has to be open.
app.use('/xrpc/*', cors());
app.use('/.well-known/*', cors());
app.route('/xrpc', xrpc);
app.route('/', wellKnown);

// Sign-in. Same-origin only: the session cookie is the credential.
app.all('/auth/*', async (c) => (await getAuth(c.env).handle(c.req.raw)) ?? c.notFound());

app.get('/healthz', (c) => c.json({ ok: true }));

// Everything else is the SPA. `not_found_handling: single-page-application`
// in wrangler.jsonc means any other path, including the old /read, /table and
// /week, opens the front page.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
