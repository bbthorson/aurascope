import type { MiddlewareHandler } from 'hono';

/**
 * Headers for the worker's own answers: sign-in and the health check. None of them
 * is a page, so nothing may load from them. The page's policy is `public/_headers`.
 */
export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
  c.header('x-content-type-options', 'nosniff');
  c.header('referrer-policy', 'strict-origin-when-cross-origin');
};
