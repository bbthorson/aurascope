import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { xrpc } from './routes/xrpc';
import { wellKnown } from './routes/well-known';
import { img } from './routes/img';
import { api } from './routes/api';
import { need } from './routes/need';
import { waitlist } from './routes/waitlist';
import { getAuth } from './auth';
import { securityHeaders } from './security';

export type Env = {
  ASSETS: Fetcher;
  SERVICE_DID: string;
  PUBLIC_URL: string;
  /** D1 holding sealed OAuth sessions (`bsky_auth`, created on first use). */
  DB: D1Database;
  /** Worker secret, 32+ random characters: `wrangler secret put SESSION_SECRET`. */
  SESSION_SECRET: string;
  /**
   * IP rate limiting for /api/reading. Optional in the type because local dev
   * and the tests run without a binding; see `lib/rate-limit.ts` for what
   * absence means. Nothing here is ever keyed by a handle or a DID.
   */
  RATE_LIMIT?: KVNamespace;
};

const app = new Hono<{ Bindings: Env }>();

app.use('*', securityHeaders);

// The feed generator is called by other people's PDSes, so it has to be open.
// Note what is NOT in this list: /api. A rate-limited endpoint that runs work on
// our dime stays same-origin, which is the whole reason the reading is not an
// XRPC method. See routes/api.ts.
app.use('/xrpc/*', cors());
app.use('/.well-known/*', cors());

// Sign-in. Same-origin only, like /api: the session cookie is the credential.
app.all('/auth/*', async (c) => (await getAuth(c.env).handle(c.req.raw)) ?? c.notFound());

app.route('/xrpc', xrpc);
app.route('/api', need);
app.route('/api', waitlist);
app.route('/api', api);
app.route('/', wellKnown);
app.route('/', img);

app.get('/healthz', (c) => c.json({ ok: true }));

// Everything else is the SPA. `not_found_handling: single-page-application`
// in wrangler.jsonc means deep links resolve to index.html.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
