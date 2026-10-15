/**
 * Rate limiting for the reading endpoint, in KV.
 *
 * The old in-memory limiter did not survive isolate recycling, which made it
 * decorative (docs/archive/rebuild.md). KV does survive it.
 *
 * **Keyed by a hash of the caller's IP, and by nothing else.** Not by handle,
 * not by DID, not by what was asked about. `/api/reading` is a pure function of
 * public data and stores nothing per person; the only thing worth counting here
 * is "who is spending our compute", and that is the caller, not the subject.
 * The IP is hashed so the bucket cannot be read back as a list of visitors, and
 * the entry expires on its own.
 *
 * A fixed window rather than a sliding one: the read-then-write is racy under
 * concurrency and a determined caller can straddle a boundary. That is fine.
 * This is a cost ceiling on an anonymous endpoint, not an access control.
 */

/** Requests allowed per window, per IP. */
export const LIMIT = 20;

/** KV's minimum expiration is 60s, which is also a sensible window. */
export const WINDOW_SECONDS = 60;

async function bucketKey(ip: string, now: number): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  const hex = Array.from(new Uint8Array(digest).slice(0, 16))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `rl:${hex}:${Math.floor(now / (WINDOW_SECONDS * 1000))}`;
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfter: number };

/**
 * Count this request. `store` absent means the binding is not configured, which
 * is the local-dev and test case — there is no meaningful limiting to do
 * without it, so it is allowed through rather than failing the request.
 */
export async function rateLimit(
  store: KVNamespace | undefined,
  ip: string | undefined,
  now = Date.now(),
): Promise<RateLimitResult> {
  if (!store || !ip) return { ok: true };

  const key = await bucketKey(ip, now);
  const used = Number((await store.get(key)) ?? 0);

  if (used >= LIMIT) {
    const elapsed = (now % (WINDOW_SECONDS * 1000)) / 1000;
    return { ok: false, retryAfter: Math.max(1, Math.ceil(WINDOW_SECONDS - elapsed)) };
  }

  await store.put(key, String(used + 1), { expirationTtl: WINDOW_SECONDS });
  return { ok: true };
}
