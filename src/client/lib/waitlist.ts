/**
 * Join the app's waiting list. An email address and nothing else is sent, and
 * nothing is kept on this device. Every failure has a printable line.
 */

export type WaitlistResult = { ok: true } | { ok: false; message: string };

export async function joinWaitlist(email: string, fetchImpl: typeof fetch = fetch): Promise<WaitlistResult> {
  let res: Response;
  try {
    res = await fetchImpl('/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
  } catch {
    return { ok: false, message: 'Could not reach Aurascope. Check your connection and try again.' };
  }
  if (res.ok) return { ok: true };
  let message = '';
  try {
    message = ((await res.json()) as { message?: string }).message ?? '';
  } catch {
    /* a non-JSON error body */
  }
  return {
    ok: false,
    message: message || (res.status === 429 ? 'Too many tries. Give it a moment.' : 'Something went wrong. Try again later.'),
  };
}
