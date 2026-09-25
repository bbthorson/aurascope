import type { MiddlewareHandler } from 'hono';

/**
 * Security headers for the documents we serve.
 *
 * The old Next config carried a CSP and it should not have been lost in the
 * teardown. The policy is written against what the app genuinely loads — the
 * font host, the public appview, the Bluesky image CDNs — so anything else
 * being pulled in is a mistake we want to hear about rather than tolerate.
 *
 * `style-src` needs 'unsafe-inline' because the design leans on inline style
 * attributes: per-sheet fibre offsets and the --ink-density that carries
 * saturation. That is a deliberate trade, not an oversight; scripts stay strict.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://cdn.bsky.app https://av-cdn.bsky.app",
  // OAuth needs more than the appview, and this line is the one that decides
  // whether sign-in works at all:
  //
  //   plc.directory        — handle/DID resolution, the first half of the flow
  //   bsky.social          — the handle resolver the client is configured with,
  //                          and the authorization server for Bluesky accounts
  //   *.bsky.network       — where Bluesky-hosted PDSes actually live, e.g.
  //                          morel.us-east.host.bsky.network. The token and
  //                          DPoP requests go to the PDS, not to bsky.social.
  //
  // OAuth connects directly from the browser to arbitrary federated PDS hosts
  // (PDSes can be self-hosted on any https domain). So connect-src allows https:
  "connect-src 'self' https:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();

  // XRPC responses are consumed by other services, not rendered — a document
  // policy on them is noise, and frame-ancestors on JSON means nothing.
  if (c.req.path.startsWith('/xrpc/')) return;

  c.header('content-security-policy', CSP);
  c.header('x-content-type-options', 'nosniff');
  c.header('referrer-policy', 'strict-origin-when-cross-origin');
  c.header('permissions-policy', 'geolocation=(), microphone=(), camera=()');
};
