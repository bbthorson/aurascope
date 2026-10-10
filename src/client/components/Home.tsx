import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CARDS, MOODS, pigmentName, token, type CardId, type Mood } from '@aurascope/brand';
import { moonAndRising, sunSign } from '../../shared/astrology-utils';
import { chartWeeks, drift, SIGN_MOOD, tiltFor } from '../../shared/aura/sign-palette';
import { searchPlaces, type Place } from '../lib/places';
import { saveWallpaper } from '../lib/wallpaper';
import { Orb } from './Orb';

type Step = 'sun' | 'chart' | 'now' | 'explain' | 'card' | 'take';
const QUESTIONS: Step[] = ['sun', 'chart', 'now'];

/** A blank self, before anything is known: a large, faint centre. */
const BLANK: Mood = { angle: 0, strength: 0 };

const colourName = (m: Mood) => pigmentName(m.angle);

/**
 * The front page: paint your aura, one question at a time.
 *
 * Each step is one screen (100dvh, no scrolling) and adds a colour to the orb,
 * the way a horoscope is built up. The chart (sun, then moon and rising) is
 * your natural palette: you, aligned. How you are right now is the centre, and
 * the distance between the two is how far the world has pulled you off it,
 * drawn as tilt. Then the page explains that, and offers the app as the way
 * back. The Bluesky side is a secondary link at the end. See docs/app.md.
 *
 * Nothing typed here is stored or sent anywhere, except a place name, to look
 * up its coordinates and timezone.
 */
export function Home({ onRead, onTable }: { onRead: () => void; onTable: () => void }) {
  const surface = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>('sun');

  const [birthday, setBirthday] = useState('');
  const [sun, setSun] = useState<string>();

  const [time, setTime] = useState('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place>();
  const [placeError, setPlaceError] = useState(false);
  const [chart, setChart] = useState<{ moon: string; rising: string }>();

  const [mood, setMood] = useState<(typeof MOODS)[number]>();
  const [card, setCard] = useState<CardId>('classical');
  const [saving, setSaving] = useState(false);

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

  // Look the birthplace up as it is typed, cancelling the previous lookup.
  useEffect(() => {
    if (place && placeQuery === place.name) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      searchPlaces(placeQuery, ctl.signal)
        .then((found) => {
          setPlaces(found.slice(0, 4));
          setPlaceError(false);
        })
        .catch((err) => {
          if ((err as Error).name !== 'AbortError') setPlaceError(true);
        });
    }, 300);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [placeQuery, place]);

  // Your natural palette: the signs you have given so far.
  const palette = useMemo(
    () => (sun ? [SIGN_MOOD[sun], ...(chart ? [SIGN_MOOD[chart.moon], SIGN_MOOD[chart.rising]] : [])] : []),
    [sun, chart],
  );
  // How far how you are now sits from that palette.
  const offset = mood ? drift({ angle: mood.angle, strength: 1 }, palette) : 0;

  // What the orb paints so far. The world's pull is drawn as tilt.
  const painting = useMemo(() => {
    if (!sun) return { history: 0, tilt: 0, weeks: [] as Mood[], now: BLANK };
    const weeks = chartWeeks(sun, chart?.moon, chart?.rising);
    const now = mood ? { angle: mood.angle, strength: 0.85 } : SIGN_MOOD[sun];
    return { history: chart ? 63 : 28, tilt: tiltFor(offset), weeks, now };
  }, [sun, chart, mood, offset]);

  const aligned = offset < 0.12;
  const howFar = offset < 0.3 ? 'a little away from' : offset < 0.6 ? 'well away from' : 'a long way from';

  const submitSun = (e: FormEvent) => {
    e.preventDefault();
    if (!birthday) return;
    setSun(sunSign(birthday));
    setStep('chart');
  };

  const submitChart = (e: FormEvent) => {
    e.preventDefault();
    if (!time || !place) return;
    setChart(moonAndRising(birthday, time, place));
    setStep('now');
  };

  const skipChart = () => {
    setChart(undefined);
    setStep('now');
  };

  const back = () => {
    const order: Step[] = ['sun', 'chart', 'now', 'explain', 'card', 'take'];
    setStep(order[Math.max(0, order.indexOf(step) - 1)]);
  };

  const save = async () => {
    if (!surface.current) return;
    setSaving(true);
    try {
      await saveWallpaper(surface.current, painting, card);
    } finally {
      setSaving(false);
    }
  };

  const restart = () => {
    setBirthday('');
    setSun(undefined);
    setTime('');
    setPlaceQuery('');
    setPlace(undefined);
    setChart(undefined);
    setMood(undefined);
    setStep('sun');
  };

  const qIndex = QUESTIONS.indexOf(step);

  return (
    <div className="surface-canvas st" ref={surface}>
      <header className="st-head">
        <span className="st-wordmark">Aurascope</span>
        {step !== 'sun' ? (
          <button type="button" className="linkish st-back" onClick={back}>
            Back
          </button>
        ) : (
          <span className="st-tag">The app you don’t open</span>
        )}
        <ol className="st-dots" aria-label="Progress">
          {QUESTIONS.map((q, i) => (
            <li
              key={q}
              className={i < qIndex || qIndex < 0 ? 'is-done' : i === qIndex ? 'is-on' : ''}
              aria-current={i === qIndex ? 'step' : undefined}
            >
              <span className="st-sr">Step {i + 1}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="st-canvas">
        <Orb
          className="st-orb"
          history={painting.history}
          tilt={painting.tilt}
          weeks={painting.weeks}
          now={painting.now}
          card={card}
        />
      </div>

      <section className="st-panel" aria-live="polite">
        {step === 'sun' && (
          <form className="st-step" onSubmit={submitSun}>
            <p className="st-eyebrow">1 of 3 · Your sun</p>
            <h1 className="st-q">When’s your birthday?</h1>
            <p className="st-hint">Your chart is your natural palette: you, when you’re aligned. Your sun is its first colour.</p>
            <label className="st-label">
              <span className="st-sr">Birthday</span>
              <input
                className="field"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
              />
            </label>
            <button className="btn btn--go st-go" type="submit" disabled={!birthday}>
              Paint it
            </button>
            <p className="st-fine">Nothing you enter here is stored.</p>
          </form>
        )}

        {step === 'chart' && sun && (
          <form className="st-step" onSubmit={submitChart}>
            <p className="st-result">
              Sun in {sun}: <b>{colourName(SIGN_MOOD[sun])}</b>, at the edge.
            </p>
            <p className="st-eyebrow">2 of 3 · Your moon and rising</p>
            <h1 className="st-q">Where and when were you born?</h1>
            <p className="st-hint">Your moon and rising fill in the rest of your palette.</p>
            <div className="st-row">
              <label className="st-label st-label--time">
                <span>Time</span>
                <input className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </label>
              <label className="st-label st-label--place">
                <span>Place</span>
                <input
                  className="field"
                  type="text"
                  placeholder="City"
                  autoComplete="off"
                  value={placeQuery}
                  onChange={(e) => {
                    setPlaceQuery(e.target.value);
                    setPlace(undefined);
                  }}
                />
              </label>
            </div>
            {!place && places.length > 0 && (
              <ul className="st-places" aria-label="Matching places">
                {places.map((p) => (
                  <li key={`${p.lat},${p.lon}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setPlace(p);
                        setPlaceQuery(p.name);
                        setPlaces([]);
                      }}
                    >
                      {p.name} <span>{p.detail}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {placeError && <p className="st-fine">Couldn’t look places up just now. You can skip this step.</p>}
            <button className="btn btn--go st-go" type="submit" disabled={!time || !place}>
              Add them
            </button>
            <button type="button" className="linkish st-skip" onClick={skipChart}>
              Don’t know your birth time? Skip this
            </button>
          </form>
        )}

        {step === 'now' && sun && (
          <div className="st-step">
            {chart ? (
              <p className="st-result">
                Moon in {chart.moon}: <b>{colourName(SIGN_MOOD[chart.moon])}</b>. {chart.rising} rising:{' '}
                <b>{colourName(SIGN_MOOD[chart.rising])}</b>, closest to you.
              </p>
            ) : (
              <p className="st-result">Your sun paints the whole field for now.</p>
            )}
            <p className="st-eyebrow">3 of 3 · Your centre</p>
            <h1 className="st-q">And how are you, right now?</h1>
            <p className="st-hint">Feeds, news and full days pull everyone off-centre. Let’s see how far.</p>
            <ul className="st-moods">
              {MOODS.map((m) => (
                <li key={m.name}>
                  <button
                    type="button"
                    aria-pressed={mood?.name === m.name}
                    className={mood?.name === m.name ? 'is-on' : ''}
                    onClick={() => setMood(m)}
                  >
                    <span className="st-swatch" style={{ background: `var(--mood-${m.name.toLowerCase()})` }} />
                    {m.name}
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn btn--go st-go" type="button" disabled={!mood} onClick={() => setStep('explain')}>
              Finish the painting
            </button>
          </div>
        )}

        {step === 'explain' && sun && mood && (
          <div className="st-step">
            <p className="st-eyebrow">Your aura</p>
            <h1 className="st-q">{aligned ? 'You’re close to aligned.' : 'The world has pulled you off-centre.'}</h1>
            <ul className="st-legend">
              <li>
                <b>The field is you, aligned.</b>{' '}
                {chart
                  ? `Your ${sun} sun at the edge, your ${chart.moon} moon, ${chart.rising} rising closest in: your natural palette.`
                  : `Your ${sun} sun: the start of your natural palette.`}
              </li>
              <li>
                <b>The centre is you, today:</b> {mood.name.toLowerCase()}, in {mood.pigment}.{' '}
                {aligned
                  ? 'That’s one of your own colours, so the painting sits flat.'
                  : `That’s ${howFar} from your own colours, so the painting tilts and the paint churns.`}
              </li>
              <li>
                <b>Aurascope helps you realign.</b> It reads sleep, movement and how full your days are,
                notices when the noise is pulling you off, and nudges you back, quietly, from your lock
                screen.
              </li>
            </ul>
            <button className="btn btn--go st-go" type="button" onClick={() => setStep('card')}>
              Choose your card
            </button>
          </div>
        )}

        {step === 'card' && sun && (
          <div className="st-step">
            <p className="st-eyebrow">Your card</p>
            <h1 className="st-q">Choose your card.</h1>
            <p className="st-hint">Same reading, different paint. Change it whenever you like.</p>
            <ul className="st-cards">
              {CARDS.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={card === c.id}
                    className={card === c.id ? 'is-on' : ''}
                    onClick={() => setCard(c.id)}
                  >
                    <Orb
                      className="st-card__preview"
                      history={painting.history}
                      tilt={painting.tilt}
                      weeks={painting.weeks}
                      now={painting.now}
                      card={c.id}
                    />
                    <span className="st-card__name">{c.name}</span>
                    <span className="st-card__note">{c.note}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="st-fine">More cards are coming.</p>
            <button className="btn btn--go st-go" type="button" onClick={() => setStep('take')}>
              Take it with you
            </button>
          </div>
        )}

        {step === 'take' && (
          <div className="st-step">
            <p className="st-eyebrow">The app you don’t open</p>
            <h1 className="st-q">Take it with you.</h1>
            <p className="st-hint">
              The world is loud. Aurascope helps you get back to your own colours, from your lock screen,
              without a single notification. It’s in development for iPhone.
            </p>
            <div className="st-actions">
              <button className="btn btn--go st-go" type="button" disabled aria-describedby="st-soon">
                Download for iPhone
              </button>
              <span id="st-soon" className="st-fine">
                Coming soon
              </span>
              <button className="btn st-go" type="button" onClick={save} disabled={saving}>
                {saving ? 'Painting…' : 'Save this as a wallpaper'}
              </button>
            </div>
            <p className="st-fine">
              It’s also a calmer way to read Bluesky.{' '}
              <button type="button" className="linkish" onClick={onRead}>
                Read your Bluesky aura
              </button>{' '}
              or{' '}
              <button type="button" className="linkish" onClick={onTable}>
                browse the table
              </button>
              .
            </p>
            <button type="button" className="linkish st-skip" onClick={restart}>
              Start again
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
