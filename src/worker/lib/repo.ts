/**
 * Reading records straight out of someone's repo.
 *
 * Repo records are world-readable, so this needs no auth — resolve the DID to
 * its PDS, then ask that PDS for the record. Which is also the reason nothing
 * private may ever be written to a repo (docs/aura-schema.md).
 */

import type { VibeVector } from '../../shared/types';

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
