import { Hono } from 'hono';
import type { Env } from '../index';
import { classifyText } from '../../shared/feed-builder';
import { observeNeed } from '../../shared/aura/observe';
import { getAuthorPosts, parseActor, resolveHandle } from '../lib/appview';
import { readNeedPublic } from '../lib/repo';
import { rateLimit } from '../lib/rate-limit';

/**
 * The reading — the first screen of onboarding, and the only thing that happens
 * before anyone is asked for anything (docs/onboarding.md principle 1).
 *
 * **Not on /xrpc, deliberately.** That path is CORS-open because other people's
 * PDSes call the feed generator. This endpoint runs classification work on our
 * dime for an anonymous caller, so it is same-origin: no `cors()` middleware is
 * mounted on `/api`, which is what keeps a browser on someone else's origin
 * from reading the result. It is also not an XRPC method and pretending it is
 * one would put a non-lexicon shape in a lexicon namespace.
 *
 * What it does NOT do, in order of how much it would cost to get wrong:
 *
 * - **No model call.** Heuristics only, the same regex classifier the feed uses.
 *   This runs unauthenticated (docs/onboarding.md open #1); a per-request model
 *   call here is a cost line and an abuse surface at the top of the funnel.
 * - **No writes.** Publishing a tuned need is a client-side write with the
 *   user's own OAuth session, into their own repo. The worker never writes to
 *   anyone's repo, and `aura-schema.md` rail 5 is why: inference is not consent.
 * - **No storage.** Nothing is kept keyed by handle or DID — no user store, no
 *   cached readings per person. The response is `no-store` for the same reason:
 *   a shared cache keyed by someone's handle is a store keyed by their handle.
 *   The only thing counted is the caller's IP, hashed, for rate limiting.
 * - **No state on the wire.** The estimate the axes come from is client-local
 *   and has no lexicon on purpose. The body carries the request and the counts
 *   it was drawn from, and nothing shaped like an `AuraState`.
 */
export const api = new Hono<{ Bindings: Env }>();

api.get('/reading', async (c) => {
  const limited = await rateLimit(c.env.RATE_LIMIT, c.req.header('cf-connecting-ip'));
  if (!limited.ok) {
    c.header('retry-after', String(limited.retryAfter));
    return c.json({ error: 'RateLimited', message: 'Too many readings. Try again shortly.' }, 429);
  }

  c.header('cache-control', 'no-store');

  const raw = c.req.query('actor');
  if (!raw) {
    return c.json({ error: 'BadRequest', message: 'Missing actor parameter' }, 400);
  }

  const parsed = parseActor(raw);
  if (!parsed) {
    return c.json({ error: 'BadRequest', message: 'Not a handle or a DID' }, 400);
  }

  const did = parsed.did ?? (parsed.handle ? await resolveHandle(parsed.handle) : null);
  if (!did) {
    return c.json({ error: 'ActorNotFound', message: `Could not resolve ${raw}` }, 404);
  }

  // A published request the person set themselves wins outright, and is handed
  // back exactly as it stands. It costs one repo read to find out, which is the
  // right trade: the alternative is computing over the top of what they said. Recomputing an observed reading over the top of
  // it would be "silently regressing a declared need back toward observation",
  // which is the thing docs/onboarding.md principle 6 exists to forbid. The
  // worker does not get to argue with someone about what they asked for.
  const published = await readNeedPublic(did);
  if (published && published.source !== 'observed') {
    return c.json({
      actor: { did, handle: parsed.handle },
      need: { $type: 'cards.scope.aura.need', ...published },
      note: 'You set this yourself, so it stands as published until you change it.',
    });
  }

  const authored = await getAuthorPosts(did);
  if (!authored) {
    return c.json({ error: 'UpstreamUnavailable', message: 'Could not read public posts' }, 502);
  }

  const reading = observeNeed(authored.posts, classifyText);

  return c.json({
    actor: { did, handle: authored.handle ?? parsed.handle },
    need: { $type: 'cards.scope.aura.need', ...reading.need },
    // One sentence saying why the aura sits where it does — phenotyping.md
    // rail 9. It is not part of the record: the lexicon caps `figure` at 64
    // characters and says it carries no semantics, so the sentence travels
    // beside the record rather than inside it, and is never published.
    note: reading.note,
    // The counts the arithmetic ran on, so it can be checked against the same
    // public posts (atproto.md §"Public metrics are auditable metrics").
    basis: reading.basis,
  });
});
