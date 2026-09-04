/**
 * Reading records straight out of someone's repo.
 *
 * Repo records are world-readable, so this needs no auth — resolve the DID to
 * its PDS, then ask that PDS for the record. Which is also the reason nothing
 * private may ever be written to a repo (docs/aura-schema.md).
 */

import type { VibeVector } from '../../shared/types';
import { AXES, clamp, zeroAxes, type NeedRecord } from '../../shared/aura/need';

type DidDoc = {
  service?: { id: string; type: string; serviceEndpoint: string }[];
};

const PLC_DIRECTORY = 'https://plc.directory';

export async function resolvePds(did: string): Promise<string | null> {
  try {
    let doc: DidDoc | null = null;

    if (did.startsWith('did:plc:')) {
      const res = await fetch(`${PLC_DIRECTORY}/${encodeURIComponent(did)}`);
      if (res.ok) doc = await res.json();
    } else if (did.startsWith('did:web:')) {
      const host = did.slice('did:web:'.length).split(':')[0];
      const res = await fetch(`https://${host}/.well-known/did.json`);
      if (res.ok) doc = await res.json();
    }

    const endpoint = doc?.service?.find(
      (s) => s.id === '#atproto_pds' || s.type === 'AtprotoPersonalDataServer',
    )?.serviceEndpoint;

    return endpoint ?? null;
  } catch {
    return null;
  }
}

export async function getRecord<T>(
  did: string,
  collection: string,
  rkey = 'self',
): Promise<T | null> {
  const pds = await resolvePds(did);
  if (!pds) return null;

  try {
    const url = new URL('/xrpc/com.atproto.repo.getRecord', pds);
    url.searchParams.set('repo', did);
    url.searchParams.set('collection', collection);
    url.searchParams.set('rkey', rkey);

    const res = await fetch(url);
    if (!res.ok) return null;

    const body = (await res.json()) as { value?: T };
    return body.value ?? null;
  } catch {
    return null;
  }
}

/**
 * The old five-planet record.
 *
 * Superseded by `readNeedPublic`. `aura-schema.md` open #4: the vibeVector is
 * supply-side vocabulary sitting in a demand-side slot, and it "should be read
 * once to seed `long`, then deprecated rather than dual-written." Nothing in
 * the worker reads it any more — the personalised feed moved to `need`. It
 * stays for that one seeding read on the client, and is not written by anything.
 *
 * @deprecated Read once to seed, then let it lapse. Do not dual-write.
 */
export async function readVibeVectorPublic(did: string): Promise<VibeVector | null> {
  const value = await getRecord<Partial<VibeVector>>(did, 'cards.scope.aura.vibeVector');
  if (!value) return null;

  const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : 0.2);
  return {
    mars: num(value.mars),
    venus: num(value.venus),
    mercury: num(value.mercury),
    moon: num(value.moon),
    saturn: num(value.saturn),
  };
}

/**
 * Someone's published `cards.scope.aura.need`, or null.
 *
 * **An expired record is absent, not current.** The lexicon says so in as many
 * words — "a need past its expiresAt must be treated as absent, not as current"
 * — and the reason is not tidiness: a stale need is misinformation. Serving
 * last month's request as though it were today's is exactly the failure the
 * `expiresAt` field exists to prevent, so this returns null rather than
 * something a caller might use anyway. A record with no parseable `expiresAt`
 * is treated the same way: we cannot show it is fresh, so we do not trust it.
 *
 * Everything else is validated rather than coerced. A malformed record is
 * absent too — the alternative is inventing axis values for someone, which is
 * the one thing this file must never do.
 */
export async function readNeedPublic(
  did: string,
  now = new Date(),
): Promise<NeedRecord | null> {
  const value = await getRecord<Record<string, unknown>>(did, 'cards.scope.aura.need');
  if (!value || typeof value !== 'object') return null;

  const expiresAt = typeof value.expiresAt === 'string' ? Date.parse(value.expiresAt) : NaN;
  if (Number.isNaN(expiresAt) || expiresAt <= now.getTime()) return null;

  const raw = value.axes;
  if (!raw || typeof raw !== 'object') return null;
  const axes = zeroAxes();
  for (const axis of AXES) {
    const n = (raw as Record<string, unknown>)[axis];
    if (typeof n !== 'number' || !Number.isFinite(n)) return null;
    axes[axis] = Math.round(clamp(n, -100, 100));
  }

  const resolution =
    typeof value.resolution === 'number' && Number.isFinite(value.resolution)
      ? Math.round(clamp(value.resolution, 0, 100))
      : 0;

  // Unknown values are not upgraded into 'declared', and 'declared' is never
  // downgraded. The worker reads this field; it has no business rewriting it.
  const source =
    value.source === 'declared' || value.source === 'blended' || value.source === 'observed'
      ? value.source
      : 'observed';

  const settledAt =
    typeof value.settledAt === 'string' ? value.settledAt : new Date(expiresAt).toISOString();

  const record: NeedRecord = {
    axes,
    resolution,
    source,
    settledAt,
    expiresAt: value.expiresAt as string,
  };
  if (typeof value.figure === 'string' && value.figure.length > 0) {
    record.figure = value.figure.slice(0, 64);
  }
  return record;
}
