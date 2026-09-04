import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sheet } from './Sheet';
import { HandleField } from './HandleField';
import { Dial } from './Dial';
import { AskCard } from './AskCard';
import { AuraMark } from './AuraMark';
import { fetchReading, ReadingError, type ReadingResponse } from '../lib/reading';
import { loadDraft, saveDraft, clearDraft } from '../lib/session';
import { blend, toRecord, type Axes, type NeedRecord } from '../../shared/aura/need';
import { TUNED_AXES, askSummary } from '../../shared/aura/ask';
import { auraInk } from '../../shared/aura/saturation';
import { PLANET_LABEL } from '../../shared/aura/supply-demand';
import { auraBands } from '../../shared/aura/figure';
import { SERVICE_DID } from '../../shared/bluesky/feeds';

/**
 * The first ten minutes.
 *
 * Four cards, and the hand ends — docs/onboarding.md principle 4 rules out any
 * step of unknown length, so the count is printed on every one of them. The
 * order is fixed by principle 1: a reading is produced before anything is asked
 * for, and the tuning step immediately changes what the person is looking at.
 *
 * What is NOT here, and deliberately: the finite stack of real cards to sort.
 * The doc has it as the calibration step and marks the interaction open
 * (open #3, "worth testing against an actual questionnaire before we call it").
 * Shipping a guess at it would make the flow longer without making it truer, so
 * the flow runs handle → reading → tune → publish until that work is done.
 */

type Step = 'handle' | 'reading' | 'tune' | 'ask';

const STEPS: Step[] = ['handle', 'reading', 'tune', 'ask'];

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
  const [step, setStep] = useState<Step>('handle');
  const [reading, setReading] = useState<ReadingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Only the axes the person actually moved. Absent is not zero: an untouched
  // axis stays observed, which is what keeps `source` honest at 'blended'.
  const [declared, setDeclared] = useState<Partial<Axes>>(draft.declared ?? {});
  const [copied, setCopied] = useState<string | null>(null);

  const run = useCallback((raw: string) => {
    setBusy(true);
    setError(null);
    setActor(raw);
    fetchReading(raw)
      .then((res) => {
        setReading(res);
        setStep('reading');
        saveDraft({ actor: raw });
      })
      .catch((err: unknown) => {
        setReading(null);
        setStep('handle');
        setError(err instanceof ReadingError ? err.message : 'The reading did not come out.');
      })
      .finally(() => setBusy(false));
  }, []);

  // Arriving from the front page: the field was already filled in there, so it
  // is not asked for a second time.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (initialActor) run(initialActor);
  }, [initialActor, run]);

  useEffect(() => {
    if (Object.keys(declared).length > 0) saveDraft({ actor, declared });
  }, [actor, declared]);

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

  const handle = reading?.actor.handle ?? reading?.actor.did;
  const position = STEPS.indexOf(step) + 1;

  return (
    <div className="flow">
      <header className="masthead wrap">
        <div className="masthead__rule">
          <button className="linkish spec" onClick={onHome}>
            &larr; aura.scope.cards
          </button>
          <span className="spec">
            Card {position} of {STEPS.length} &middot; the hand ends
          </span>
        </div>
      </header>

      <main className="wrap flow__body">
        {step === 'handle' && (
          <section className="flow__step">
            <h1 className="letterpress flow__title">One field, and it is yours.</h1>
            <p className="flow__lede">
              Type your own handle. We read what is already public, compare it to your own months
              behind it, and print what falls out. Nothing is written anywhere, and nothing is
              stored.
            </p>
            <HandleField onSubmit={run} initial={actor} busy={busy} autoFocus />
            {error && <p className="flow__error">{error}</p>}
          </section>
        )}

        {step === 'reading' && reading && observed && (
          <section className="flow__step">
            <h1 className="letterpress flow__title">Here is what we read.</h1>
            <p className="flow__lede">
              Faint on purpose. This is public posts alone, which can never be well-founded — the
              ink is how much we actually know, and the sentence underneath says where it came
              from.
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
                Now correct it
              </button>
            </div>
          </section>
        )}

        {step === 'tune' && reading && observed && tuned && (
          <section className="flow__step">
            <h1 className="letterpress flow__title">Two dials. Yours wins.</h1>
            <p className="flow__lede">
              Only two on the first pass, and they are kept apart deliberately — it is what lets
              you ask for something hard <em>and</em> calm, which nothing else serves. Move one and
              our reading is overruled, not averaged.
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
                        // Which plate, and how much of it — nothing about how
                        // either looks. The ink is named by token and the
                        // stylesheet decides what to do with it.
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
                Settle it
              </button>
            </div>
          </section>
        )}

        {step === 'ask' && record && (
          <section className="flow__step">
            <h1 className="letterpress flow__title">This is the ask.</h1>
            <p className="flow__lede">
              It is a request, not a verdict about you — which is why it is worth sending to
              someone. Anyone who reads it can answer it with an ordinary post, under their own
              name.
            </p>

            <AskCard record={record} handle={handle} />

            <div className="flow__actions">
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
                <span className="spec">The last step, honestly</span>
                <p>
                  This record belongs in <b>your</b> repo, written with your own OAuth session —
                  the worker never writes to anyone&rsquo;s. That sign-in is scaffolded and not yet
                  wired, so today the flow hands you the record rather than publishing it. Your
                  tuning is kept on this device in the meantime, so the round trip will not eat it
                  when it lands.
                </p>
                <p>
                  Once it is published, the feed that ranks against it is{' '}
                  <code className="publish__uri">{MY_AURA}</code> — pinnable in the client you
                  already use, which is the point. Nothing will chase you: the record lapses in 36
                  hours, and a lapsed request is simply absent.
                </p>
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
      </main>

      <footer className="wrap foot">
        <span className="spec">Aurascope</span>
        <span className="spec">Nothing here is stored on our side</span>
      </footer>
    </div>
  );
}
