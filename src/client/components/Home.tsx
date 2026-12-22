import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CARDS, MOODS, pigmentName, type CardId, type Mood } from '@aurascope/brand';
import { type MoodName, moodPoint, nearestMood, paint } from '@aurascope/model';
import { simulate } from '@aurascope/model/simulate';
import { moonAndRising, sunSign } from '../lib/birth-chart';
import { clearSaved, daysBetween, loadSaved, record, type Saved, save as persist, today } from '../lib/checkins';
import { searchPlaces, type Place } from '../lib/places';
import { chartWeeks, SIGN_MOOD } from '../lib/sign-palette';
import { explainTaps, HOW_WE_KNOW_NOTE, paintTaps, paintWeeks, type Suggestion, suggestUsual } from '../lib/taps';
import { saveWallpaper } from '../lib/wallpaper';
import { Orb } from './Orb';

type Step = 'intro' | 'now' | 'sun' | 'chart' | 'card' | 'usual' | 'take';
const QUESTIONS: Step[] = ['now', 'sun', 'chart'];
/** The way through, for Back. `usual` is a side question, so it remembers where it came from. */
const ORDER: Step[] = ['intro', 'now', 'sun', 'chart', 'card', 'take'];

const colourName = (m: Mood) => pigmentName(m.angle);

/**
 * The two ends of what the wallpaper does, painted by the same model the app
 * runs: a steady stretch and an unsettled one, from the simulator
 * (docs/model.md). The date is arbitrary.
 */
const DEMO_DAY = '2026-01-01';
const lifeOf = (life: 'steady' | 'unsettledMonth') => paint(simulate(life, DEMO_DAY, { seed: 3 }), DEMO_DAY);
const DEMOS = {
  steady: { label: 'Steady days', painting: lifeOf('steady') },
  busy: { label: 'Busy days', painting: lifeOf('unsettledMonth') },
} as const;
type Demo = keyof typeof DEMOS;

/** The eight moods, to choose one of. */
function MoodGrid({ value, onPick }: { value?: string; onPick: (m: (typeof MOODS)[number]) => void }) {
  return (
    <ul className="st-moods">
      {MOODS.map((m) => (
        <li key={m.name}>
          <button type="button" aria-pressed={value === m.name} className={value === m.name ? 'is-on' : ''} onClick={() => onPick(m)}>
            <span className="st-swatch" style={{ background: `var(--mood-${m.name.toLowerCase()})` }} />
            {m.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** How thin a birth chart is painted. It is a starting palette, not something we know. */
const CHART_CONFIDENCE = 0.55;

/**
 * The front page: what Aurascope is, shown first, then made yours.
 *
 * The first screen is the idea: a wallpaper that shows how your days are going.
 * Steady days settle into one colour, busy days layer up, and you can flip
 * between the two. Then one tap on how you are right now paints a first
 * wallpaper. A birth chart is an optional extra for a personal starting
 * palette. The page ends on the app, and on saving the painting as a wallpaper
 * today. See docs/app.md and docs/model.md.
 *
 * Once there are enough check-ins, it asks whether the middle of them is your
 * usual. Only your answer sets it, and all it does is tilt the painting.
 *
 * Each tap on how you are is kept on this device, once a day, and the next visit
 * paints the wallpaper they have built up (`lib/checkins.ts`). Nothing
 * is sent anywhere, except a place name, to look up its coordinates and
 * timezone.
 */
export function Home() {
  const surface = useRef<HTMLDivElement>(null);
  // What this device remembers: earlier check-ins, and the chosen card.
  const [saved, setSaved] = useState(loadSaved);
  const [returning, setReturning] = useState(saved.checkins.length > 0);
  const [step, setStep] = useState<Step>(returning ? 'now' : 'intro');
  const [demo, setDemo] = useState<Demo>('steady');

  const [birthday, setBirthday] = useState('');
  const [sun, setSun] = useState<string>();

  const [time, setTime] = useState('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [place, setPlace] = useState<Place>();
  const [placeError, setPlaceError] = useState(false);
  const [chart, setChart] = useState<{ moon: string; rising: string }>();

  const [mood, setMood] = useState<(typeof MOODS)[number]>();
  const [card, setCardState] = useState<CardId>(saved.card);
  const update = (next: Saved) => {
    setSaved(next);
    persist(next);
  };
  const setCard = (c: CardId) => {
    setCardState(c);
    update({ ...saved, card: c });
  };

  // Their usual: the mood being tried on, what we suggested if we asked, and
  // where the question came from.
  const [usual, setUsual] = useState<MoodName>();
  const [suggested, setSuggested] = useState<Suggestion | null>(null);
  const [usualFrom, setUsualFrom] = useState<Step>('take');
  const current = saved.home && nearestMood(saved.home);
  const [saving, setSaving] = useState(false);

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

  // What the orb paints. On the first screen it is the demo. After that it is
  // this person's own check-ins, with today's tap previewed as it is made. A
  // chart, if they give one, is a thin wash behind the first tap until real days
  // exist.
  const day = today();
  // Agreeing with the suggestion keeps the exact middle of their check-ins, not the
  // named mood nearest to it, and choosing what is already set changes nothing.
  const trying = useMemo(() => {
    if (step !== 'usual' || !usual) return saved.home;
    if (usual === suggested?.mood) return suggested.home;
    return usual === current ? saved.home : moodPoint(usual);
  }, [step, usual, suggested, current, saved.home]);
  const painting = useMemo(() => {
    if (step === 'intro') return DEMOS[demo].painting;
    const list = mood ? record(saved.checkins, day, mood.angle) : saved.checkins;
    if (sun && list.length === 1) {
      return paintWeeks(chartWeeks(sun, chart?.moon, chart?.rising), day, {
        history: chart ? 63 : 28,
        now: { angle: list[0].angle, strength: 0.85 },
        confidence: CHART_CONFIDENCE,
      });
    }
    return paintTaps(list, day, trying);
  }, [step, demo, mood, sun, chart, saved.checkins, day, trying]);

  const openUsual = (from: Step, suggestion: Suggestion | null) => {
    setSuggested(suggestion);
    setUsual(suggestion?.mood ?? current);
    setUsualFrom(from);
    setStep('usual');
  };

  /** Keep today's answer on this device, then ask about their usual if it is time. */
  const commitMood = () => {
    if (!mood) return;
    const next = { ...saved, checkins: record(saved.checkins, day, mood.angle) };
    update(next);
    const suggestion = suggestUsual(next, day);
    if (suggestion) openUsual('now', suggestion);
    else setStep(returning ? 'take' : 'sun');
  };

  /** Any answer, including none, counts as asked. */
  const answerUsual = (home: Saved['home']) => {
    update({ ...saved, home, homeAsked: day });
    setStep('take');
  };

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
    setStep('card');
  };

  const skipChart = () => {
    setChart(undefined);
    setStep('card');
  };

  const skipChartEntirely = () => {
    setSun(undefined);
    setChart(undefined);
    setStep('card');
  };

  const back = () => setStep(step === 'usual' ? usualFrom : ORDER[Math.max(0, ORDER.indexOf(step) - 1)]);

  const save = async () => {
    if (!surface.current) return;
    setSaving(true);
    try {
      await saveWallpaper(surface.current, painting, card);
    } finally {
      setSaving(false);
    }
  };

  /** Plain sentences on why the wallpaper looks the way it does. */
  const how = useMemo(() => explainTaps(saved.checkins, day, saved.home), [saved.checkins, day, saved.home]);

  const forget = () => {
    clearSaved();
    setSaved({ checkins: [], card: 'classical' });
    setCardState('classical');
    setReturning(false);
    restart();
    setStep('intro');
  };

  const restart = () => {
    setBirthday('');
    setSun(undefined);
    setTime('');
    setPlaceQuery('');
    setPlace(undefined);
    setChart(undefined);
    setMood(undefined);
    setStep(returning ? 'now' : 'intro');
  };

  const qIndex = QUESTIONS.indexOf(step);

  const howWeKnow = how.length > 0 && (
    <details className="st-how">
      <summary>How we know</summary>
      <ul>
        {how.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="st-fine">{HOW_WE_KNOW_NOTE}</p>
    </details>
  );

  return (
    <div className="st" ref={surface}>
      <header className="st-head">
        <span className="st-wordmark">Aurascope</span>
        {step !== 'intro' && !(returning && step === 'now') ? (
          <button type="button" className="linkish st-back" onClick={back}>
            Back
          </button>
        ) : (
          <span className="st-tag">A wallpaper for how your days are going</span>
        )}
        {step !== 'intro' && !returning && (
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
        )}
      </header>

      <div className="st-canvas">
        <Orb className="st-orb" painting={painting} card={card} />
      </div>

      <section className="st-panel" aria-live="polite">
        {step === 'intro' && (
          <div className="st-step">
            <h1 className="st-q">A wallpaper that shows how your days are going.</h1>
            <p className="st-hint">
              Steady days settle into one calm colour. Busy days layer up, a quiet cue to slow down. It
              updates on its own, with no notifications.
            </p>
            <ul className="st-demo" aria-label="See the difference">
              {(Object.keys(DEMOS) as Demo[]).map((d) => (
                <li key={d}>
                  <button
                    type="button"
                    aria-pressed={demo === d}
                    className={demo === d ? 'is-on' : ''}
                    onClick={() => setDemo(d)}
                  >
                    {DEMOS[d].label}
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn btn--go st-go" type="button" onClick={() => setStep('now')}>
              Make mine
            </button>
            <p className="st-fine">Your check-ins stay on this device. Nothing is sent anywhere.</p>
          </div>
        )}

        {step === 'now' && (
          <div className="st-step">
            <p className="st-eyebrow">
              {returning ? `Day ${daysBetween(saved.checkins[0].day, day) + 1}` : '1 of 3 · Right now'}
            </p>
            <h1 className="st-q">{returning ? 'How are you today?' : 'How are you right now?'}</h1>
            <p className="st-hint">
              {returning
                ? 'One tap a day. Your wallpaper builds up with every check-in.'
                : 'One tap. It paints the centre of your wallpaper.'}
            </p>
            {returning && howWeKnow}
            <MoodGrid value={mood?.name} onPick={setMood} />
            <button className="btn btn--go st-go" type="button" disabled={!mood} onClick={commitMood}>
              {returning ? 'Update my wallpaper' : 'Next'}
            </button>
          </div>
        )}

        {step === 'sun' && (
          <form className="st-step" onSubmit={submitSun}>
            <p className="st-eyebrow">2 of 3 · Optional</p>
            <h1 className="st-q">Add your birth chart?</h1>
            <p className="st-hint">
              If you like astrology, your chart gives you a personal set of colours to start from. Real
              days paint over it as they happen.
            </p>
            <label className="st-label">
              <span className="st-sr">Birthday</span>
              <input
                className="field"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
              />
            </label>
            <button className="btn btn--go st-go" type="submit" disabled={!birthday}>
              Add my chart
            </button>
            <button type="button" className="linkish st-skip" onClick={skipChartEntirely}>
              Skip this
            </button>
          </form>
        )}

        {step === 'chart' && sun && (
          <form className="st-step" onSubmit={submitChart}>
            <p className="st-result">
              Sun in {sun}: <b>{colourName(SIGN_MOOD[sun])}</b>.
            </p>
            <p className="st-eyebrow">3 of 3 · Optional</p>
            <h1 className="st-q">Where and when were you born?</h1>
            <p className="st-hint">Your moon and rising fill in the rest of your colours.</p>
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
            <p className="st-fine">Only the city name is sent, to find its coordinates.</p>
            {placeError && <p className="st-fine">Couldn’t look places up just now. You can skip this step.</p>}
            <button className="btn btn--go st-go" type="submit" disabled={!time || !place}>
              Add them
            </button>
            <button type="button" className="linkish st-skip" onClick={skipChart}>
              Don’t know your birth time? Skip this
            </button>
          </form>
        )}

        {step === 'card' && mood && (
          <div className="st-step">
            <p className="st-eyebrow">Your style</p>
            <h1 className="st-q">Choose a style.</h1>
            <p className="st-hint">Same wallpaper, different paint. Change it whenever you like.</p>
            <ul className="st-cards">
              {CARDS.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={card === c.id}
                    className={card === c.id ? 'is-on' : ''}
                    onClick={() => setCard(c.id)}
                  >
                    <Orb className="st-card__preview" painting={painting} card={c.id} />
                    <span className="st-card__name">{c.name}</span>
                    <span className="st-card__note">{c.note}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="st-fine">More cards are coming.</p>
            <button className="btn btn--go st-go" type="button" onClick={() => setStep('take')}>
              Next
            </button>
          </div>
        )}

        {step === 'usual' && (
          <div className="st-step">
            <h1 className="st-q">
              {!suggested ? 'What is your usual?' : current ? 'Has your usual changed?' : `Is ${suggested.mood} your usual?`}
            </h1>
            {/* Not an `st-hint`: those are hidden on short phones, and this is what it does. */}
            <p className="st-result">
              {suggested && current
                ? `It is set to ${current}, but your last four weeks sit nearer ${suggested.mood}.`
                : `${suggested ? 'It is the middle of your check-ins. ' : ''}When today is far from your usual, the painting tilts.`}
            </p>
            <MoodGrid value={usual} onPick={(m) => setUsual(m.name as MoodName)} />
            <button
              className="btn btn--go st-go"
              type="button"
              disabled={!usual}
              onClick={() => answerUsual(trying)}
            >
              {usual ? `${usual} is my usual` : 'Choose one'}
            </button>
            {suggested ? (
              <button type="button" className="linkish st-skip" onClick={() => answerUsual(saved.home)}>
                {current ? `Keep ${current}` : 'Not now'}
              </button>
            ) : (
              current && (
                <button type="button" className="linkish st-skip" onClick={() => answerUsual(undefined)}>
                  Don’t use a usual
                </button>
              )
            )}
          </div>
        )}

        {step === 'take' && (
          <div className="st-step">
            <p className="st-eyebrow">Coming to iPhone</p>
            <h1 className="st-q">Your wallpaper, kept up to date.</h1>
            <p className="st-hint">
              The app reads your sleep, activity and calendar on your phone and repaints your wallpaper
              through the day. Nothing leaves your phone, and there are no notifications.
            </p>
            <div className="st-actions">
              <button className="btn btn--go st-go" type="button" onClick={save} disabled={saving}>
                {saving ? 'Painting…' : 'Save this as a wallpaper'}
              </button>
              <button className="btn st-go" type="button" disabled aria-describedby="st-soon">
                Download for iPhone
              </button>
              <span id="st-soon" className="st-fine">
                Coming soon
              </span>
            </div>
            {howWeKnow}
            <button type="button" className="linkish st-skip" onClick={() => setStep('card')}>
              Change style
            </button>
            {saved.checkins.length > 1 && (
              <button type="button" className="linkish st-skip" onClick={() => openUsual('take', null)}>
                {current ? `Your usual is ${current}. Change it` : 'Set your usual'}
              </button>
            )}
            <button type="button" className="linkish st-skip" onClick={forget}>
              Clear my check-ins
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
