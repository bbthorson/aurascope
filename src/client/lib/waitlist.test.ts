import { describe, it, expect } from 'vitest';
import { joinWaitlist } from './waitlist';

const reply = (status: number, body?: unknown) =>
  (async () => ({ ok: status < 400, status, json: async () => body }) as Response) as unknown as typeof fetch;

describe('joinWaitlist', () => {
  it('sends the address and nothing else', async () => {
    let sent: { url: string; body: string } | undefined;
    const fake = (async (url: string, init: RequestInit) => {
      sent = { url, body: String(init.body) };
      return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
    }) as unknown as typeof fetch;
    expect(await joinWaitlist('a@b.com', fake)).toEqual({ ok: true });
    expect(sent!.url).toBe('/api/waitlist');
    expect(JSON.parse(sent!.body)).toEqual({ email: 'a@b.com' });
  });

  it('shows the worker’s own message when it has one', async () => {
    expect(await joinWaitlist('x', reply(400, { message: 'That does not look like an email address.' }))).toEqual({
      ok: false,
      message: 'That does not look like an email address.',
    });
  });

  it('has a line for a rate limit, a server error with no body, and no network', async () => {
    expect(await joinWaitlist('a@b.com', reply(429, {}))).toMatchObject({ ok: false, message: expect.stringMatching(/Too many/) });
    const noBody = (async () => ({ ok: false, status: 500, json: async () => Promise.reject(new Error('x')) }) as unknown as Response) as typeof fetch;
    expect(await joinWaitlist('a@b.com', noBody)).toMatchObject({ ok: false, message: expect.stringMatching(/Something went wrong/) });
    const offline = (async () => {
      throw new TypeError('offline');
    }) as unknown as typeof fetch;
    expect(await joinWaitlist('a@b.com', offline)).toMatchObject({ ok: false, message: expect.stringMatching(/Could not reach/) });
  });
});
