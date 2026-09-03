import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { xrpc } from './routes/xrpc';
import { wellKnown } from './routes/well-known';
import { img } from './routes/img';
import { securityHeaders } from './security';

export type Env = {
  ASSETS: Fetcher;
  SERVICE_DID: string;
  PUBLIC_URL: string;
};

const app = new Hono<{ Bindings: Env }>();

app.use('*', securityHeaders);

// The feed generator is called by other people's PDSes, so it has to be open.
app.use('/xrpc/*', cors());
app.use('/.well-known/*', cors());

app.route('/xrpc', xrpc);
app.route('/', wellKnown);
app.route('/', img);

app.get('/healthz', (c) => c.json({ ok: true }));

// Everything else is the SPA. `not_found_handling: single-page-application`
// in wrangler.jsonc means deep links resolve to index.html.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
