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

/**
 * Two fetch destinations on this path are chosen by someone else: the host of a
 * `did:web`, and the `serviceEndpoint` inside whatever document comes back. Both
 * are now reachable from an unauthenticated request (`/api/reading?actor=`), and
 * an unauthenticated endpoint that will fetch an arbitrary URL on request is an
 * SSRF hole — the same one `routes/img.ts` keeps an allowlist for, and the same
 * `169.254.169.254` that `img.test.ts` names.
 *
 * A PDS can legitimately be on any domain, so an allowlist is not available
 * here the way it is for the image CDNs. What is available is refusing the
 * destinations that are never a real PDS:
 *
 *   - anything but https — the endpoint above arrived as plain `http://`
 *   - IP literals, v4 and v6 — a PDS is named, not numbered, and this is how
 *     link-local metadata and loopback get reached
 *   - loopback and internal names — localhost, *.local, *.internal, *.home.arpa
 *   - credentials in the URL, which are only ever there to smuggle something
 *   - a port — an ATProto PDS is on 443. `did:web:example.com%3A3000` is legal
 *     in the DID spec and is a soft spot we do not need to leave open.
 *
 * This does not defeat DNS rebinding: a name we allow can resolve to a private
 * address. Workers' fetch does not route to RFC1918 from the edge, so that is
 * the layer relied on for it, and it is worth knowing that is where the line is
 * rather than believing this function is the whole defence.
 */
export function isPlausiblePdsOrigin(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }

  if (url.protocol !== 'https:') return false;
  if (url.username || url.password) return false;
  if (url.port) return false;

  const host = url.hostname.toLowerCase();

  // IPv6 arrives from the URL parser bracketed; IPv4 as four bare octets.
  if (host.startsWith('[') || host.includes(':')) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false;

  // A bare label is a host on someone's internal network, not a PDS.
  if (!host.includes('.') || host.endsWith('.')) return false;

  return !['.local', '.internal', '.localhost', '.home.arpa', '.lan'].some((suffix) =>
    host.endsWith(suffix),
  );
}

/**
 * A record read from a stranger's PDS is a response we do not control the size
 * of. The ceiling is generous for a single record and small enough that a
 * hostile endpoint cannot make us buffer its whole disk.
 */
const MAX_RECORD_BYTES = 512 * 1024;

async function readJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) return null;

  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_RECORD_BYTES) return null;

  return (await res.json()) as T;
}

export async function resolvePds(did: string): Promise<string | null> {
  try {
    let doc: DidDoc | null = null;

    if (did.startsWith('did:plc:')) {
      // Fixed host, so only the path is caller-controlled, and it is encoded.
      doc = await readJson<DidDoc>(`${PLC_DIRECTORY}/${encodeURIComponent(did)}`);
    } else if (did.startsWith('did:web:')) {
      const host = did.slice('did:web:'.length).split(':')[0];
      const origin = `https://${host}`;
      if (!isPlausiblePdsOrigin(origin)) return null;
      doc = await readJson<DidDoc>(`${origin}/.well-known/did.json`);
    }

    const endpoint = doc?.service?.find(
      (s) => s.id === '#atproto_pds' || s.type === 'AtprotoPersonalDataServer',
    )?.serviceEndpoint;

    if (typeof endpoint !== 'string' || !isPlausiblePdsOrigin(endpoint)) return null;
    return endpoint;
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

    const body = await readJson<{ value?: T }>(url.toString());
    return body?.value ?? null;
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
