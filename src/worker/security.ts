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
  // NOT a wildcard, and that has a known cost: a self-hosted PDS on some other
  // origin will still be blocked, because ATProto lets an account's PDS be
  // anywhere and a strict connect-src cannot enumerate "anywhere". The two ways
  // to close that gap, neither taken here:
  //
  //   (a) relax to `connect-src https:` — honest about what OAuth needs, and
  //       gives up most of what this directive was buying.
  //   (b) proxy the OAuth metadata and token exchange through this worker, so
  //       connect-src stays 'self'. Costs a route and puts us in the path of an
  //       auth exchange we currently never see.
  //
  // (b) is the better end state; (a) is what to reach for if self-hosted PDSes
  // need to work before then. This is a decision to take deliberately rather
  // than to discover from a support ticket.
  "connect-src 'self' https://public.api.bsky.app https://plc.directory https://bsky.social https://*.bsky.network",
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
