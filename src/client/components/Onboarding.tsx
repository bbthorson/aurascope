import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OAuthSession } from '@atproto/oauth-client-browser';
import { Sheet } from './Sheet';
import { HandleField } from './HandleField';
import { Dial } from './Dial';
import { AskCard } from './AskCard';
import { AuraMark } from './AuraMark';
import { fetchReading, ReadingError, type ReadingResponse } from '../lib/reading';
import { loadDraft, saveDraft, clearDraft, type OnboardingStep } from '../lib/session';
import { blend, toRecord, type Axes, type NeedRecord } from '../../shared/aura/need';
import { TUNED_AXES, askSentence, askSummary } from '../../shared/aura/ask';
import { auraInk } from '../../shared/aura/saturation';
import { PLANET_LABEL } from '../../shared/aura/supply-demand';
import { auraBands } from '../../shared/aura/figure';
import { SERVICE_DID } from '../../shared/bluesky/feeds';
import {
  initOAuth,
  signIn,
  signOut,
  publishNeedRecord,
  deleteNeedRecord,
  type PublishedRecordMeta,
} from '../atp-oauth';

/**
 * The first ten minutes.
 *
 * Four cards, and the hand ends — docs/onboarding.md principle 4 rules out any
 * step of unknown length, so the count is printed on every one of them. The
 * order is fixed by principle 1: a reading is produced before anything is asked
 * for, and the tuning step immediately changes what the person is looking at.
 */

type Step = OnboardingStep;

const STEPS: Step[] = ['handle', 'reading', 'tune', 'ask'];

const STEP_LABELS: Record<Step, string> = {
  handle: 'Handle',
  reading: 'Reading',
  tune: 'Tune',
  ask: 'The Ask',
};

const MY_AURA = `at://${SERVICE_DID}/app.bsky.feed.generator/my-aura`;

export function Onboarding({
  initialActor,
  onTable,
  onHome,
}: {
  initialActor?: string;
  onTable: () => void;
  onHome: () => void;
}) {
  const draft = useRef(loadDraft()).current;

  const [actor, setActor] = useState(initialActor ?? draft.actor ?? '');
  const [step, setStep] = useState<Step>(draft.step && draft.step !== 'handle' ? draft.step : 'handle');
  const [reading, setReading] = useState<ReadingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Only the axes the person actually moved. Absent is not zero: an untouched
  // axis stays observed, which is what keeps `source` honest at 'blended'.
  const [declared, setDeclared] = useState<Partial<Axes>>(draft.declared ?? {});
  const [copied, setCopied] = useState<string | null>(null);

  // ATProto OAuth state
  const [session, setSession] = useState<OAuthSession | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishedMeta, setPublishedMeta] = useState<PublishedRecordMeta | null>(null);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  useEffect(() => {
    initOAuth().then((activeSession) => {
      if (activeSession) {
        setSession(activeSession);
      }
      if (window.location.pathname.startsWith('/oauth/callback')) {
        window.history.replaceState(null, '', '/read');
      }
    });
  }, []);

  const run = useCallback(
    (raw: string) => {
      setBusy(true);
      setError(null);
      setActor(raw);
      fetchReading(raw)
        .then((res) => {
          setReading(res);
          const targetStep = draft.step && draft.step !== 'handle' ? draft.step : 'reading';
          setStep(targetStep);
          saveDraft({ actor: raw, declared, step: targetStep });
        })
        .catch((err: unknown) => {
          setReading(null);
          setStep('handle');
          setError(err instanceof ReadingError ? err.message : 'The reading did not come out.');
        })
        .finally(() => setBusy(false));
    },
    [declared, draft.step],
  );

  // Arriving from the front page: the field was already filled in there, so it
  // is not asked for a second time.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (initialActor) {
      run(initialActor);
    } else if (draft.actor) {
      run(draft.actor);
    }
  }, [initialActor, draft.actor, run]);

  useEffect(() => {
    saveDraft({ actor, declared, step });
  }, [actor, declared, step]);

  const observed: Axes | null = reading?.need.axes ?? null;

  const tuned = useMemo(() => {
    if (!observed) return null;
    const hasAny = Object.keys(declared).length > 0;
    return blend(observed, hasAny ? declared : null);
  }, [observed, declared]);

  // The legend and the mark read from one list, so a ring and its bar can
  // never disagree about how much of a plate is going down.
  const plates = useMemo(() => (tuned ? auraBands(tuned.axes) : []), [tuned]);

  const record: NeedRecord | null = useMemo(() => {
    if (!reading || !tuned) return null;
    return {
      ...toRecord(tuned.axes, reading.need.resolution, tuned.source),
      figure: reading.need.figure,
    };
  }, [reading, tuned]);

  const copy = (what: string, text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(what);
        window.setTimeout(() => setCopied(null), 2400);
      },
      () => setCopied(null),
    );
  };

  const handlePublish = async () => {
    if (!record) return;
    if (!session) {
      const targetActor = actor || reading?.actor.handle || reading?.actor.did || '';
      try {
        await signIn(targetActor);
      } catch (err: unknown) {
        setPublishError(err instanceof Error ? err.message : 'Could not initialize Bluesky sign-in.');
      }
      return;
    }

    setPublishing(true);
    setPublishError(null);
    try {
      const meta = await publishNeedRecord(record, session);
      setPublishedMeta(meta);
      setPublishStatus('Record active on your personal repo');
    } catch (err: unknown) {
      setPublishError(err instanceof Error ? err.message : 'Failed to publish need record.');
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!session) return;
    setPublishing(true);
    setPublishError(null);
    try {
      await deleteNeedRecord(session);
      setPublishedMeta(null);
      setPublishStatus('Need record removed from your repository.');
    } catch (err: unknown) {
      setPublishError(err instanceof Error ? err.message : 'Failed to remove need record.');
    } finally {
      setPublishing(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setSession(null);
    setPublishedMeta(null);
    setPublishStatus(null);
  };

  const handle = reading?.actor.handle ?? reading?.actor.did;
  const bskyFeedUrl = `https://bsky.app/profile/${SERVICE_DID}/feed/my-aura`;
  const bskyPostText = record
    ? `My current ask on @aurascope: "${askSentence(record.axes)}"\n\nTune what to send or create: https://aura.scope.cards`
    : '';
  const bskyComposeUrl = `https://bsky.app/intent/compose?text=${encodeURIComponent(bskyPostText)}`;

  return (
    <div className="flow">
      <header className="masthead wrap">
        <div className="masthead__rule">
          <button className="linkish spec" onClick={onHome}>
            &larr; aura.scope.cards
          </button>
          <nav className="hand-nav" aria-label="Onboarding Progress">
            {STEPS.map((s, idx) => {
              const isCurrent = s === step;
              const isPast = STEPS.indexOf(s) < STEPS.indexOf(step);
              const isClickable =
                s === 'handle' ||
                (s === 'reading' && reading !== null) ||
                (s === 'tune' && reading !== null) ||
                (s === 'ask' && record !== null);

              return (
                <button
                  key={s}
                  type="button"
                  className={`hand-nav__item${isCurrent ? ' is-active' : ''}${isPast ? ' is-past' : ''}`}
                  disabled={!isClickable || isCurrent || busy}
                  onClick={() => setStep(s)}
                  title={isCurrent ? `Current: ${STEP_LABELS[s]}` : `Go to card: ${STEP_LABELS[s]}`}
                >
                  <span className="hand-nav__no">0{idx + 1}</span>
                  <span className="hand-nav__name">{STEP_LABELS[s]}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="wrap flow__body">
        {busy ? (
          <section className="flow__step flow__step--busy" aria-live="polite">
            <Sheet index={1} className="card--pressing">
              <div className="pressing-body">
                <div className="pressing-header">
                  <span className="badge">Running the press</span>
                  <span className="spec">{actor}</span>
                </div>
                <div className="pressing-animation">
                  <div className="pressing-rings" aria-hidden="true">
                    <span className="ring ring--1" />
                    <span className="ring ring--2" />
                    <span className="ring ring--3" />
                  </div>
                  <h2 className="letterpress pressing-title">Reading posts against your baseline</h2>
                  <p className="pressing-subtitle">
                    Sampling recent cadence &middot; Computing historical median &middot; Separating five planetary plates
                  </p>
                </div>
              </div>
            </Sheet>
          </section>
        ) : (
          <>
            {step === 'handle' && (
              <section className="flow__step">
                <h1 className="letterpress flow__title">One field, and it is yours.</h1>
                <p className="flow__lede">
                  Type your Bluesky handle. We read your public posts, compare recent cadence
                  against your months-long baseline, and separate your demand signals across five
                  planetary plates. Nothing is stored on our servers.
                </p>
                <HandleField onSubmit={run} initial={actor} busy={busy} autoFocus />
                {error && <p className="flow__error">{error}</p>}
              </section>
            )}

            {step === 'reading' && reading && observed && (
              <section className="flow__step">
                <h1 className="letterpress flow__title">Here is your observed baseline.</h1>
                <p className="flow__lede">
                  This is what an algorithm or reader sees from your public activity alone. The ink
                  resolution shows statistical confidence against your history. The sentence
                  underneath names the request your posting pattern produces.
                </p>

                <div className="reading">
                  <Sheet index={3} className="card--reading">
                    <div className="reading__body">
                      <div className="reading__rule">
                        <span className="spec">{handle}</span>
                        <span className="spec">Resolution {reading.need.resolution}%</span>
                      </div>

                      <div className="reading__mark">
                        <AuraMark
                          axes={observed}
                          resolution={reading.need.resolution}
                          className="aura--reading"
                          label={`Your aura: a request of ${askSummary(observed)}`}
                        />
                        <div className="reading__figures">
                          <p
                            className="reading__figure letterpress"
                            style={{ opacity: auraInk(reading.need.resolution) }}
                          >
                            {reading.need.figure ?? 'Unprinted'}
                          </p>
                          <p className="reading__ask">
                            Asking for <b>{askSummary(observed)}</b>
                          </p>
                        </div>
                      </div>

                      <p className="reading__note">{reading.note}</p>

                      {reading.basis && (
                        <dl className="basis">
                          <div>
                            <dt className="spec">Posts read</dt>
                            <dd>{reading.basis.posts}</dd>
                          </div>
                          <div>
                            <dt className="spec">Classified</dt>
                            <dd>{reading.basis.classified}</dd>
                          </div>
                          <div>
                            <dt className="spec">Recent / baseline</dt>
                            <dd>
                              {reading.basis.recent} / {reading.basis.baseline}
                            </dd>
                          </div>
                          <div>
                            <dt className="spec">Span</dt>
                            <dd>{reading.basis.spanDays}d</dd>
                          </div>
                        </dl>
                      )}
                      {!reading.basis && (
                        <p className="reading__note">
                          This is the request you published yourself, handed back as it stands.
                        </p>
                      )}
                    </div>
                  </Sheet>
                </div>

                <p className="flow__aside">
                  <button
                    className="linkish"
                    onClick={() => {
                      setReading(null);
                      setStep('handle');
                    }}
                  >
                    Read a different handle
                  </button>
                </p>

                <div className="flow__go">
                  <button className="btn btn--go" onClick={() => setStep('tune')}>
                    Now tune your signal &rarr;
                  </button>
                </div>
              </section>
            )}

            {step === 'tune' && reading && observed && tuned && (
              <section className="flow__step">
                <h1 className="letterpress flow__title">Two dials. Yours wins.</h1>
                <p className="flow__lede">
                  Overrule the baseline with your actual intent. Move a dial to declare what you need
                  right now&mdash;calm vs. rigorous, fresh vs. timeless. Your declared position
                  overrides the observed pattern completely so custom feeds and friends know what to
                  deliver.
                </p>

                <Sheet index={6} className="card--tune">
                  <div className="tune">
                    <div className="dials">
                      {TUNED_AXES.map((axis) => (
                        <Dial
                          key={axis}
                          axis={axis}
                          observed={observed[axis]}
                          declared={declared[axis]}
                          onChange={(value) => setDeclared((prev) => ({ ...prev, [axis]: value }))}
                          onClear={() =>
                            setDeclared((prev) => {
                              const next = { ...prev };
                              delete next[axis];
                              return next;
                            })
                          }
                        />
                      ))}
                    </div>

                    {/* The tuning step has to immediately change what the person is
                        looking at — principle 1, second half. This is that change:
                        the ask, and the planets it will actually pull, live. */}
                    <div className="preview">
                      <p className="preview__ask">
                        Asking for <b>{askSummary(tuned.axes)}</b>
                        <span className="spec preview__source">{tuned.source}</span>
                      </p>
                      <div className="preview__plates">
                        <AuraMark
                          axes={tuned.axes}
                          className="aura--tune"
                          seed={4}
                          label={`Your aura as tuned: a request of ${askSummary(tuned.axes)}`}
                        />
                        <ul className="weights">
                          {plates.map(({ planet, tokenName, coverage }) => {
                            const plate = {
                              '--plate': `var(${tokenName})`,
                              '--laid': `${Math.round(coverage * 100)}%`,
                            } as React.CSSProperties;
                            return (
                              <li key={planet} style={plate}>
                                <span className="weights__label spec">
                                  <i className="weights__plate" aria-hidden="true" />
                                  {PLANET_LABEL[planet]}
                                </span>
                                <span className="weights__track">
                                  <span className="weights__fill" />
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      <p className="preview__note">
                        The plates, relative to each other — the heaviest is what the feed will send
                        most of. A request of nothing in particular leaves them level, because we do
                        not invent a preference for someone who has not expressed one.
                      </p>
                    </div>
                  </div>
                </Sheet>

                <p className="flow__aside">
                  <button className="linkish" onClick={() => setStep('reading')}>
                    Back to the reading
                  </button>
                </p>

                <div className="flow__go">
                  <button className="btn btn--go" onClick={() => setStep('ask')}>
                    Settle your ask &rarr;
                  </button>
                </div>
              </section>
            )}

            {step === 'ask' && record && (
              <section className="flow__step">
                <h1 className="letterpress flow__title">This is your ask card.</h1>
                <p className="flow__lede">
                  An intentional demand beacon for feeds and mutuals. It parameterizes your custom
                  feed, gives friends a clear cue on what to post or reply with, and tells creators
                  what your circle is craving.
                </p>

                <AskCard record={record} handle={handle} />

                <div className="flow__actions">
                  <a
                    href={bskyComposeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--go btn--bsky"
                  >
                    Broadcast Ask to Bluesky &nearr;
                  </a>
                  <a
                    href={bskyFeedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                  >
                    Pin &lsquo;my-aura&rsquo; Feed in Bluesky &nearr;
                  </a>
                  <button
                    className="btn"
                    onClick={() => copy('ask', askSummary(record.axes))}
                  >
                    {copied === 'ask' ? 'Copied' : 'Copy the ask'}
                  </button>
                  <button
                    className="btn"
                    onClick={() =>
                      copy('record', JSON.stringify({ $type: 'cards.scope.aura.need', ...record }, null, 2))
                    }
                  >
                    {copied === 'record' ? 'Copied' : 'Copy the record'}
                  </button>
                </div>

                <Sheet index={9} className="card--publish">
                  <div className="publish">
                    <div className="publish__status-line">
                      <span className="spec">Sovereign ATProto Publishing</span>
                      <span className="badge">cards.scope.aura.need</span>
                    </div>

                    <p>
                      This record belongs in <b>your</b> repo, signed with your own OAuth session —
                      the worker never writes to anyone&rsquo;s. When published, the custom feed
                      generator <code className="publish__uri">{MY_AURA}</code> ranks posts directly
                      against your stated appetite. The record automatically lapses in 36 hours.
                    </p>

                    {session ? (
                      <div className="publish__status">
                        <div className="publish__status-line">
                          <span>
                            Connected as <b>@{session.sub}</b>
                          </span>
                          <button className="linkish spec" onClick={handleSignOut}>
                            Disconnect
                          </button>
                        </div>
                        {publishedMeta ? (
                          <div className="publish__links">
                            <span className="spec">Active on your repository:</span>
                            <code className="publish__uri">{publishedMeta.uri}</code>
                            {publishStatus && <p className="spec">{publishStatus}</p>}
                          </div>
                        ) : null}
                        <div className="publish__actions">
                          <button
                            className="btn btn--go"
                            disabled={publishing}
                            onClick={handlePublish}
                          >
                            {publishing
                              ? 'Publishing to repo...'
                              : publishedMeta
                              ? 'Update published record'
                              : 'Publish to your repo now'}
                          </button>
                          {publishedMeta && (
                            <button
                              className="btn"
                              disabled={publishing}
                              onClick={handleUnpublish}
                            >
                              Unpublish
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="publish__actions">
                        <button
                          className="btn btn--go btn--bsky"
                          disabled={publishing}
                          onClick={handlePublish}
                        >
                          {publishing ? 'Connecting...' : 'Sign in with Bluesky to Publish'}
                        </button>
                      </div>
                    )}

                    {publishError && <p className="flow__error">{publishError}</p>}

                    <div className="publish__links">
                      <span className="spec">Direct Bluesky Links</span>
                      <a
                        href={bskyFeedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="publish__link-item"
                      >
                        Pin &lsquo;my-aura&rsquo; Feed generator in Bluesky &rarr;
                      </a>
                      <a
                        href={bskyComposeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="publish__link-item"
                      >
                        Broadcast ask intent to your mutuals on Bluesky &rarr;
                      </a>
                    </div>

                    <div className="flow__go">
                      <button className="btn btn--go" onClick={onTable}>
                        Read the table meanwhile
                      </button>
                      <button
                        className="linkish"
                        onClick={() => {
                          clearDraft();
                          setDeclared({});
                          setReading(null);
                          setStep('handle');
                        }}
                      >
                        Start again
                      </button>
                    </div>
                  </div>
                </Sheet>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="wrap foot">
        <span className="spec">Aurascope</span>
        <span className="spec">Nothing here is stored on our side</span>
      </footer>
    </div>
  );
}
