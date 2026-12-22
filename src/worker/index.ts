import { Hono } from 'hono';
import { getAuth } from './auth';
import { securityHeaders } from './security';

export type Env = {
  ASSETS: Fetcher;
  PUBLIC_URL: string;
  /** D1 holding sealed OAuth sessions (`bsky_auth`, created on first use). */
  DB: D1Database;
  /** Worker secret, 32+ random characters: `wrangler secret put SESSION_SECRET`. */
  SESSION_SECRET: string;
};

const app = new Hono<{ Bindings: Env }>();

// Paths answered here must also be in `run_worker_first` in wrangler.jsonc.
app.use('/auth/*', securityHeaders);
app.use('/healthz', securityHeaders);

// Sign-in. Same-origin only: the session cookie is the credential.
app.all('/auth/*', async (c) => (await getAuth(c.env).handle(c.req.raw)) ?? c.notFound());

app.get('/healthz', (c) => c.json({ ok: true }));

// Everything else is the SPA. `not_found_handling: single-page-application`
// in wrangler.jsonc means any other path, including the old /read, /table and
// /week, opens the front page.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
