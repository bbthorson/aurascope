import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPlausiblePdsOrigin, readNeedPublic } from './repo';

/** Tested at the fetch boundary. The account and every record here are invented. */

const DID = 'did:plc:wren';
const PDS = 'https://pds.example';
const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();

/** A repo on `endpoint` holding `record`; returns every URL that was fetched. */
function repoHolding(record: unknown, endpoint = PDS) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (input: Request | string | URL) => {
    const href = input instanceof Request ? input.url : String(input);
    calls.push(href);
    const url = new URL(href);
    if (url.hostname === 'plc.directory') {
      return Response.json({
        service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: endpoint }],
      });
    }
    return record ? Response.json({ value: record }) : Response.json({ error: 'RecordNotFound' }, { status: 400 });
  });
  return calls;
}

const published = {
  axes: { arousal: 40, valence: 0, novelty: 0, demand: 0, company: 0 },
  resolution: 80,
  source: 'declared',
  settledAt: inDays(-1),
  expiresAt: inDays(1),
};

afterEach(() => vi.unstubAllGlobals());

describe('a published need', () => {
  it('is read back as it was published', async () => {
    repoHolding(published);
    expect(await readNeedPublic(DID)).toEqual(published);
  });

  it('is absent once it has expired, not slightly out of date', async () => {
    repoHolding({ ...published, expiresAt: inDays(-1) });
    expect(await readNeedPublic(DID)).toBeNull();
  });

  it('is absent without an expiry: freshness we cannot show, we do not claim', async () => {
    const { expiresAt: _, ...undated } = published;
    repoHolding(undated);
    expect(await readNeedPublic(DID)).toBeNull();
  });

  it('is absent when an axis is missing, rather than filled in', async () => {
    repoHolding({ ...published, axes: { arousal: 40 } });
    expect(await readNeedPublic(DID)).toBeNull();
  });
});

describe('the server will not fetch wherever it is pointed', () => {
  // The feed's caller names their own DID, so two fetch destinations are chosen
  // by whoever made the request: the host of a did:web, and the serviceEndpoint
  // inside the document it returns. See isPlausiblePdsOrigin.

  it('refuses the destinations that are never a real PDS', () => {
    for (const bad of [
      'https://169.254.169.254', // link-local metadata
      'https://127.0.0.1',
      'https://[::1]',
      'https://localhost',
      'https://pds.local',
      'https://box.internal',
      'http://pds.example', // downgrade
      'https://user:pw@pds.example', // credentials
      'https://pds.example:8443', // a PDS is on 443
      'not-a-url',
    ]) {
      expect(isPlausiblePdsOrigin(bad), bad).toBe(false);
    }
  });

  it('still accepts a PDS anywhere it can legitimately be', () => {
    for (const ok of [
      'https://morel.us-east.host.bsky.network',
      'https://bsky.social',
      'https://pds.someone-elses-domain.example',
    ]) {
      expect(isPlausiblePdsOrigin(ok), ok).toBe(true);
    }
  });

  it('never reaches an attacker-named did:web host', async () => {
    const calls = repoHolding(published);
    expect(await readNeedPublic('did:web:169.254.169.254')).toBeNull();
    expect(calls).toEqual([]);
  });

  it('never follows a serviceEndpoint into somewhere it should not go', async () => {
    const calls = repoHolding(published, 'http://127.0.0.1:8787');
    expect(await readNeedPublic(DID)).toBeNull();
    expect(calls.map((c) => new URL(c).hostname)).toEqual(['plc.directory']);
  });
});
