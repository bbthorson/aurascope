import { describe, it, expect, vi } from 'vitest';
import { fetchReading, ReadingError } from './reading';

const ok = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

const fail = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

const reading = {
  actor: { did: 'did:plc:abc', handle: 'reader.bsky.social' },
  need: { $type: 'cards.scope.aura.need', axes: {}, resolution: 12 },
  note: 'Recent posts run Mars.',
};

describe('fetchReading', () => {
  it('refuses what the worker would refuse, without a round trip', async () => {
    const fetchImpl = vi.fn();
    await expect(fetchReading('not a handle', { fetchImpl })).rejects.toBeInstanceOf(ReadingError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('normalises the handle before asking', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(reading));
    await fetchReading('  @Reader.BSKY.social ', { fetchImpl });
    expect(fetchImpl.mock.calls[0][0]).toBe('/api/reading?actor=reader.bsky.social');
  });

  it('passes a DID through as typed', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(reading));
    await fetchReading('did:plc:abc', { fetchImpl });
    expect(fetchImpl.mock.calls[0][0]).toBe('/api/reading?actor=did%3Aplc%3Aabc');
  });

  it('returns the reading', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(reading));
    await expect(fetchReading('reader.bsky.social', { fetchImpl })).resolves.toMatchObject({
      note: 'Recent posts run Mars.',
    });
  });

  it('carries retry-after when the press is busy', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(fail(429, { message: 'Too many readings.' }, { 'retry-after': '30' }));
    await expect(fetchReading('reader.bsky.social', { fetchImpl })).rejects.toMatchObject({
      kind: 'ratelimited',
      retryAfter: 30,
      message: 'Too many readings.',
    });
  });

  it('names an unresolvable handle as not found', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(fail(404, {}));
    await expect(fetchReading('nobody.bsky.social', { fetchImpl })).rejects.toMatchObject({
      kind: 'notfound',
    });
  });

  it('distinguishes the appview being down from the handle being wrong', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(fail(502, {}));
    await expect(fetchReading('reader.bsky.social', { fetchImpl })).rejects.toMatchObject({
      kind: 'upstream',
    });
  });

  it('turns a dead connection into a printable line', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(fetchReading('reader.bsky.social', { fetchImpl })).rejects.toMatchObject({
      kind: 'network',
      message: 'Could not reach the press.',
    });
  });

  it('lets an abort through rather than dressing it as a failure', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchImpl = vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError'));
    await expect(
      fetchReading('reader.bsky.social', { fetchImpl, signal: controller.signal }),
    ).rejects.not.toBeInstanceOf(ReadingError);
  });
});
