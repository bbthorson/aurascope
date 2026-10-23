import { Hono } from 'hono';
import type { Env } from '../index';
import { rateLimit } from '../lib/rate-limit';

/**
 * The app's waiting list. The first thing this worker keeps about a person, so
 * it keeps as little as possible.
 *
 * What is stored: an email address and the day it was added. Nothing else: not
 * the IP, not the handle, not what they did on the page. The address is used to
 * say when the app is ready and for nothing else.
 *
 * What is not said: whether an address was already on the list. A repeat and a
 * first signup get the same answer, so the endpoint cannot be used to find out
 * who has signed up.
 *
 * Same-origin, no cors(), rate limited by hashed IP like /api/reading.
 */
export const waitlist = new Hono<{ Bindings: Env }>();

const MAX_LENGTH = 254;
/** One @, something either side, a dot in the domain. Real validation is the inbox. */
const EMAIL = /^[^\s@]+@[^\s@.]+\.[^\s@]+$/;

export const normaliseEmail = (raw: unknown): string | null => {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return email.length <= MAX_LENGTH && EMAIL.test(email) ? email : null;
};

waitlist.post('/waitlist', async (c) => {
  c.header('cache-control', 'no-store');

  const limited = await rateLimit(c.env.RATE_LIMIT, c.req.header('cf-connecting-ip'));
  if (!limited.ok) {
    c.header('retry-after', String(limited.retryAfter));
    return c.json({ error: 'RateLimited', message: 'Too many tries. Give it a moment.' }, 429);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'BadRequest', message: 'That did not look right.' }, 400);
  }
  const email = normaliseEmail((body as { email?: unknown } | null)?.email);
  if (!email) return c.json({ error: 'BadRequest', message: 'That does not look like an email address.' }, 400);

  try {
    await c.env.DB.prepare('CREATE TABLE IF NOT EXISTS waitlist (email TEXT PRIMARY KEY, added TEXT NOT NULL)').run();
    await c.env.DB.prepare('INSERT OR IGNORE INTO waitlist (email, added) VALUES (?, ?)')
      .bind(email, new Date().toISOString().slice(0, 10))
      .run();
  } catch {
    return c.json({ error: 'Unavailable', message: 'Could not save that just now. Try again later.' }, 503);
  }
  return c.json({ ok: true });
});
