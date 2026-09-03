import { Hono } from 'hono';
import type { Env } from '../index';

/**
 * Same-origin image relay, so photographs can be screened to halftone.
 *
 * Halftoning needs pixel access, pixel access needs CORS, and we do not control
 * whether the CDN sends it. The client tries a direct anonymous load first and
 * only falls back here, so in the good case this route is never touched.
 *
 * Strictly allowlisted. An open relay is an SSRF hole and a bandwidth donation,
 * and neither is worth a dot screen.
 */
const ALLOWED_HOSTS = new Set([
  'cdn.bsky.app',
  'av-cdn.bsky.app',
  'video.bsky.app',
]);

const MAX_BYTES = 8 * 1024 * 1024;

export const img = new Hono<{ Bindings: Env }>();

img.get('/img', async (c) => {
  const raw = c.req.query('url');
  if (!raw) return c.text('Missing url', 400);

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return c.text('Malformed url', 400);
  }

  if (target.protocol !== 'https:' || !ALLOWED_HOSTS.has(target.hostname)) {
    return c.text('Host not allowed', 403);
  }

  const upstream = await fetch(target.toString(), {
    headers: { accept: 'image/*' },
    cf: { cacheTtl: 86_400, cacheEverything: true },
  });

  if (!upstream.ok) return c.text('Upstream refused', 502);

  const type = upstream.headers.get('content-type') ?? '';
  if (!type.startsWith('image/')) return c.text('Not an image', 415);

  const length = Number(upstream.headers.get('content-length') ?? 0);
  if (length > MAX_BYTES) return c.text('Too large', 413);

  return new Response(upstream.body, {
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=86400, immutable',
      'access-control-allow-origin': '*',
    },
  });
});
