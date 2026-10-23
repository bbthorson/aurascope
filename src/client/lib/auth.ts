/**
 * Sign-in and publishing, from the browser's side.
 *
 * The OAuth flow itself runs on the worker (@bbthorson/atproto-cf-auth); the
 * browser holds only a session cookie. Publishing the tuned `need` is a request
 * to our own worker, which writes to the person's repo with their session.
 */
import { createAuthClient, takeAuthError, type User } from '@bbthorson/atproto-cf-auth/client';
import type { NeedRecord } from '../../shared/aura/need';

export type { User };
export { takeAuthError };

const auth = createAuthClient();

export const getUser = (): Promise<User | null> => auth.getUser().catch(() => null);

/** Navigates to Bluesky; throws an `AuthError` with a displayable message. */
export const signIn = (handle: string, returnTo = '/read'): Promise<void> => auth.signIn(handle, { returnTo });

export const signOut = (): Promise<void> => auth.signOut();

export interface PublishedRecordMeta {
  uri: string;
  cid: string;
}

async function send(method: 'PUT' | 'DELETE', record?: NeedRecord): Promise<Response> {
  const res = await fetch('/api/need', {
    method,
    headers: { 'content-type': 'application/json' },
    body: record ? JSON.stringify(record) : undefined,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
    throw new Error(
      body.error === 'signed_out' ? 'Your sign-in has lapsed. Connect again.' : (body.message ?? 'Request failed.'),
    );
  }
  return res;
}

/** Writes `cards.scope.aura.need/self` to the signed-in person's repo. */
export const publishNeedRecord = async (record: NeedRecord): Promise<PublishedRecordMeta> =>
  (await send('PUT', record)).json();

/** Deletes `cards.scope.aura.need/self` from their repo. */
export const deleteNeedRecord = async (): Promise<void> => {
  await send('DELETE');
};
