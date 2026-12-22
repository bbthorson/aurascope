import type { MiddlewareHandler } from 'hono';

/**
 * Security headers for the documents we serve.
 *
 * The old Next config carried a CSP and it should not have been lost in the
 * teardown. The policy is written against what the app genuinely loads — the
 * font host and the birthplace geocoder — so anything else being pulled in is a
 * mistake we want to hear about rather than tolerate.
 *
 * `style-src` allows 'unsafe-inline' for inline style attributes, such as a mood's
 * swatch. That is a deliberate trade, not an oversight; scripts stay strict.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  // The geocoder looks up a birthplace (src/client/lib/places.ts); only the typed
  // place name is sent.
  "connect-src 'self' https://geocoding-api.open-meteo.com",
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
