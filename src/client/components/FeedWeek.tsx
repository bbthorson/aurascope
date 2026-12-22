import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Orb } from './Orb';
import { dailyTension, readFeed, type FeedReading } from '../../shared/aura/consumption';
import { fetchFollowsFeed, FeedError } from '../lib/feedWeek';
import { getUser, signIn, signOut, takeAuthError, type User } from '../lib/auth';
import { loadSaved, today } from '../lib/checkins';
import { paintWeeks } from '../lib/taps';
import { token } from '@aurascope/brand';

/**
 * Your own feed, painted.
 *
 * Sign in, and the page reads who you follow and their recent public posts,
 * scores how tense each day was against your own usual, and paints it with the
 * same model as the wallpaper (docs/model.md). It reads in this browser: the
 * posts are scored here, and nothing is stored or sent to us.
 *
 * It needs a sign-in so the account it reads is provably the person's own, not
 * one typed in. And it says what it is: what your follows posted, which is
 * what your feed offered you, not what you saw.
 */

type State =
  | { kind: 'loading' }
  | { kind: 'signedOut'; error?: string }
  | { kind: 'reading'; user: User }
  | { kind: 'done'; user: User; reading: FeedReading }
  | { kind: 'failed'; user: User; message: string };

export function FeedWeek({ onHome }: { onHome: () => void }) {
  const surface = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const card = useMemo(() => loadSaved().card, []);

  // The browser chrome takes this page's ground while it is up.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const el = surface.current;
    if (!meta || !el) return;
    const previous = meta.content;
    meta.content = token('--ground', el);
    return () => {
      meta.content = previous;
    };
  }, []);

  useEffect(() => {
    const failed = takeAuthError();
    const ctl = new AbortController();
    getUser().then((user) => {
      if (ctl.signal.aborted) return;
      if (!user) return setState({ kind: 'signedOut', error: failed?.message });
      setState({ kind: 'reading', user });
      fetchFollowsFeed(user.did, { signal: ctl.signal })
        .then(({ posts }) => {
          const reading = readFeed(dailyTension(posts), today());
          setState({ kind: 'done', user, reading });
        })
        .catch((err: unknown) => {
          if (ctl.signal.aborted) return;
          setState({
            kind: 'failed',
            user,
            message: err instanceof FeedError ? err.message : 'Could not read your feed just now.',
          });
        });
    });
    return () => ctl.abort();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!handle.trim()) return;
    setBusy(true);
    try {
      await signIn(handle, '/week');
    } catch (err) {
      setState({ kind: 'signedOut', error: err instanceof Error ? err.message : 'Could not sign in.' });
      setBusy(false);
    }
  };

  const leave = async () => {
    await signOut().catch(() => undefined);
    setState({ kind: 'signedOut' });
  };

  const reading = state.kind === 'done' ? state.reading.painting : null;
  const painting = useMemo(
    () =>
      reading &&
      paintWeeks(reading.weeks, today(), {
        history: reading.history,
        now: reading.now,
        tilt: reading.tilt,
        roughness: reading.churn,
      }),
    [reading],
  );

  return (
    <div className="surface-canvas st" ref={surface}>
      <header className="st-head">
        <span className="st-wordmark">Aurascope</span>
        <button type="button" className="linkish st-back" onClick={onHome}>
          Back
        </button>
      </header>

      <div className="st-canvas">
        {painting && (
          <Orb className="st-orb" painting={painting} card={card} />
        )}
      </div>

      <section className="st-panel" aria-live="polite">
        {state.kind === 'loading' && <p className="st-hint">One moment.</p>}

        {state.kind === 'signedOut' && (
          <form className="st-step" onSubmit={submit}>
            <p className="st-eyebrow">Your feed</p>
            <h1 className="st-q">See how tense your feed has been.</h1>
            <p className="st-hint">
              Sign in with Bluesky and Aurascope reads who you follow and their recent posts, then paints how tense
              each day was against your own usual. It happens in this browser: nothing is stored and nothing is sent
              to us. It shows what your feed offered you, not what you saw.
            </p>
            <label className="st-label">
              <span className="st-sr">Your Bluesky handle</span>
              <input
                className="field"
                type="text"
                name="handle"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                inputMode="url"
                enterKeyHint="go"
                placeholder="you.bsky.social"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
              />
            </label>
            {state.error && <p className="st-fine">{state.error}</p>}
            <button className="btn btn--go st-go" type="submit" disabled={!handle.trim() || busy}>
              {busy ? 'Opening Bluesky…' : 'Sign in with Bluesky'}
            </button>
            <p className="st-fine">Only your own account can be read. A handle you type is only used to sign in.</p>
          </form>
        )}

        {state.kind === 'reading' && (
          <div className="st-step">
            <p className="st-eyebrow">Your feed</p>
            <h1 className="st-q">Reading your feed…</h1>
            <p className="st-hint">Looking at who you follow and what they posted lately.</p>
          </div>
        )}

        {state.kind === 'failed' && (
          <div className="st-step">
            <p className="st-eyebrow">Your feed</p>
            <h1 className="st-q">That didn’t work.</h1>
            <p className="st-hint">{state.message}</p>
            <button type="button" className="linkish st-skip" onClick={leave}>
              Sign out
            </button>
          </div>
        )}

        {state.kind === 'done' && (
          <div className="st-step">
            <p className="st-eyebrow">Your feed{state.user.handle ? ` · ${state.user.handle}` : ''}</p>
            <h1 className="st-q">{state.reading.painting ? 'Your feed, painted.' : 'Not enough to paint yet.'}</h1>
            <p className="st-hint">{state.reading.because}</p>
            {state.reading.painting && (
              <p className="st-fine">
                This is what the accounts you follow posted, which is what your feed offered you, not what you saw.
                The scoring is a rough keyword reading, so treat it as a hint.
              </p>
            )}
            <button type="button" className="linkish st-skip" onClick={leave}>
              Sign out
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
