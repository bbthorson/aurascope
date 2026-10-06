import { Hono } from 'hono';
import { Agent } from '@atproto/api';
import type { Env } from '../index';
import { getAuth } from '../auth';

const COLLECTION = 'cards.scope.aura.need';

/**
 * Publishing the person's own `cards.scope.aura.need` to their own repo, using
 * their OAuth session. The worker writes only here, only on an explicit request
 * from the signed-in person, and only to the repo of the DID on the session —
 * the DID is never taken from the request.
 *
 * Same-origin, no cors(): the cookie is the credential.
 */
export const need = new Hono<{ Bindings: Env }>();

need.put('/need', async (c) => {
  const session = await getAuth(c.env).getOAuthSession(c.req.raw);
  if (!session) return c.json({ error: 'signed_out' }, 401);

  let record: unknown;
  try {
    record = await c.req.json();
  } catch {
    return c.json({ error: 'bad_request' }, 400);
  }
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return c.json({ error: 'bad_request' }, 400);
  }

  try {
    const res = await new Agent(session).com.atproto.repo.putRecord({
      repo: session.did,
      collection: COLLECTION,
      rkey: 'self',
      validate: false,
      record: { ...record, $type: COLLECTION },
    });
    return c.json({ uri: res.data.uri, cid: res.data.cid });
  } catch (err) {
    return c.json({ error: 'pds_error', message: err instanceof Error ? err.message : 'PDS write failed' }, 502);
  }
});

need.delete('/need', async (c) => {
  const session = await getAuth(c.env).getOAuthSession(c.req.raw);
  if (!session) return c.json({ error: 'signed_out' }, 401);
  try {
    await new Agent(session).com.atproto.repo.deleteRecord({
      repo: session.did,
      collection: COLLECTION,
      rkey: 'self',
    });
    return c.json({ ok: true });
  } catch (err) {
    return c.json({ error: 'pds_error', message: err instanceof Error ? err.message : 'PDS delete failed' }, 502);
  }
});
