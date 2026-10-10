import { useEffect, useRef, useState } from 'react';
import { MOODS, SAMPLE_WEEKS, token, type Mood } from '@aurascope/brand';
import { HandleField } from './HandleField';
import { Orb } from './Orb';

const TENSE: Mood = { angle: 135, strength: 0.85 };

/** How much history the slider is showing, in words. */
function historyLabel(days: number): string {
  if (days < 2) return 'Day 1';
  if (days < 14) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

/**
 * The front page: the landing page for the app.
 *
 * The product is a native app that reads how someone is from signals on their
 * phone and paints it as their wallpaper (docs/app.md). It is not out yet, so
 * the page says so, demonstrates the orb live, and keeps the one thing that
 * works today — a reading from public Bluesky posts — as the way to try it.
 *
 * It sits on the canvas surface (`.surface-canvas`), the app's identity, while
 * the reading flow and the table are still on paper.
 */
export function Home({
  onStart,
  onTable,
}: {
  onStart: (raw: string) => void;
  onTable: () => void;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const [history, setHistory] = useState(90);
  const [shifted, setShifted] = useState(false);
  const [consistent, setConsistent] = useState(false);

  // The browser chrome takes this page's ground while it is up, and gives the
  // paper ground back when it goes.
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

  const weeks = consistent ? SAMPLE_WEEKS.consistent : SAMPLE_WEEKS.variable;

  return (
    <div className="surface-canvas lp" ref={surface}>
      <header className="lp-wrap lp-nav">
        <span className="lp-wordmark">Aurascope</span>
        <nav className="lp-nav__links" aria-label="On this page">
          <a href="#read">How to read it</a>
          <a href="#how">How it works</a>
          <a href="#try" className="btn btn--go">
            Try it now
          </a>
        </nav>
      </header>

      <main>
        {/* ---- hero ---- */}
        <section className="lp-wrap lp-hero">
          <div className="lp-hero__text">
            <span className="badge">In development · iPhone first</span>
            <h1 className="lp-hero__title">
              The app you <em>don’t</em> open.
            </h1>
            <p className="lp-lede">
              Aurascope reads how you are from what’s already on your phone (sleep, movement, how
              full your day is) and paints it as your wallpaper. No notifications. Nothing leaves your
              phone.
            </p>
            <div className="lp-actions">
              <a href="#try" className="btn btn--go">
                Try a reading now
              </a>
              <a href="#read" className="linkish">
                How to read the orb
              </a>
            </div>
          </div>

          <figure className="lp-hero__orb">
            <Orb
              className="lp-orb"
              history={history}
              tilt={shifted ? 0.7 : 0}
              weeks={weeks}
              now={shifted ? TENSE : undefined}
            />
            <figcaption className="lp-controls">
              <label className="lp-range">
                <span>
                  History: <b>{historyLabel(history)}</b>
                </span>
                <input
                  type="range"
                  min={1}
                  max={120}
                  value={history}
                  onChange={(e) => setHistory(Number(e.target.value))}
                />
              </label>
              <div className="lp-toggles">
                <button
                  type="button"
                  className={`btn${shifted ? ' is-on' : ''}`}
                  aria-pressed={shifted}
                  onClick={() => setShifted((v) => !v)}
                >
                  A mood shift
                </button>
                <button
                  type="button"
                  className={`btn${consistent ? ' is-on' : ''}`}
                  aria-pressed={consistent}
                  onClick={() => setConsistent((v) => !v)}
                >
                  A steady season
                </button>
              </div>
              <span className="lp-note">A demo orb. Drag through a season.</span>
            </figcaption>
          </figure>
        </section>

        {/* ---- how to read it ---- */}
        <section id="read" className="lp-wrap lp-section">
          <h2 className="lp-h2">How to read it</h2>
          <ul className="lp-read">
            <li>
              <Orb className="lp-orb lp-orb--mini" history={2} weeks={SAMPLE_WEEKS.consistent} />
              <h3>The centre is you, now.</h3>
              <p>
                Its colour is your mood. Its size is how reactive you are: big when you’re new or
                unsettled, small once you have a steady baseline.
              </p>
            </li>
            <li>
              <Orb className="lp-orb lp-orb--mini" history={90} weeks={SAMPLE_WEEKS.variable} />
              <h3>The field is your history.</h3>
              <p>
                Further out is further back. An even colour means a consistent season; mixed colour
                shows when things changed.
              </p>
            </li>
            <li>
              <Orb
                className="lp-orb lp-orb--mini"
                history={90}
                tilt={0.7}
                weeks={SAMPLE_WEEKS.consistent}
                now={TENSE}
              />
              <h3>A tilt means something shifted.</h3>
              <p>
                When your mood moves, the disc tips and the paint churns. That’s your cue to align:
                tell it how you actually are.
              </p>
            </li>
          </ul>
          <p className="lp-goal">
            What you’re aiming for: <b>a small, solid centre and an even field.</b>
          </p>
        </section>

        {/* ---- how it works ---- */}
        <section id="how" className="lp-wrap lp-section">
          <h2 className="lp-h2">It works in the background</h2>
          <ol className="lp-steps">
            <li>
              <span className="lp-steps__no">1</span>
              <h3>It reads</h3>
              <p>
                Sleep, heart rate, movement and your calendar, with your permission, on the phone.
                Nothing is uploaded.
              </p>
            </li>
            <li>
              <span className="lp-steps__no">2</span>
              <h3>It paints</h3>
              <p>
                Your wallpaper and widgets update every few hours, so you see your aura whenever you
                pick up your phone.
              </p>
            </li>
            <li>
              <span className="lp-steps__no">3</span>
              <h3>It suggests</h3>
              <p>
                One small suggestion on your lock screen when it would help: a quiet hour before a run
                of meetings, something slow tonight.
              </p>
            </li>
          </ol>
        </section>

        {/* ---- the palette ---- */}
        <section className="lp-wrap lp-section">
          <h2 className="lp-h2">Every mood has a pigment</h2>
          <p className="lp-sub">
            Two measures from the psychology of emotion, energy and pleasantness, choose the colour.
            Strong moods paint full pigment; mild ones barely mark the canvas.
          </p>
          <ul className="lp-palette">
            {MOODS.map((m) => (
              <li key={m.name}>
                <span
                  className="lp-swatch"
                  style={{ background: `var(--mood-${m.name.toLowerCase()})` }}
                  aria-hidden="true"
                />
                {m.name}
              </li>
            ))}
          </ul>
        </section>

        {/* ---- astrology you can audit ---- */}
        <section className="lp-wrap lp-section">
          <h2 className="lp-h2">Astrology you can audit</h2>
          <p className="lp-sub">Set how witchy the writing is. The numbers never change.</p>
          <div className="lp-audit">
            <figure className="lp-card">
              <span className="spec">Plain</span>
              <blockquote>You slept badly and today is busy. Go easy before noon.</blockquote>
            </figure>
            <figure className="lp-card">
              <span className="spec">Mystic</span>
              <blockquote>Saturn presses on a short night. Let the morning stay quiet.</blockquote>
            </figure>
            <figure className="lp-card lp-card--plain">
              <span className="spec">How we know · example</span>
              <ul>
                <li>5h 40m sleep, below your usual</li>
                <li>Resting heart rate up this morning</li>
                <li>Four meetings after 1pm</li>
              </ul>
            </figure>
          </div>
        </section>

        {/* ---- what it won't do ---- */}
        <section className="lp-wrap lp-section">
          <h2 className="lp-h2">What it won’t do</h2>
          <ul className="lp-promises">
            <li>
              <h3>Notify you</h3>
              <p>Ever. It lives on your lock screen, not in your face.</p>
            </li>
            <li>
              <h3>Upload you</h3>
              <p>
                Readings are made on the phone. Sharing anything is opt-in, and only what you choose to
                say.
              </p>
            </li>
            <li>
              <h3>Diagnose you</h3>
              <p>It’s a reading, not a medical device. It tells you what it noticed, and why.</p>
            </li>
          </ul>
        </section>

        {/* ---- the postcard ---- */}
        <section className="lp-wrap lp-section lp-postcard">
          <figure className="lp-postcard__card">
            <Orb className="lp-orb lp-orb--card" history={35} tilt={0.3} weeks={SAMPLE_WEEKS.variable} weave />
            <span className="lp-postcard__month">October</span>
          </figure>
          <div className="lp-postcard__text">
            <h2 className="lp-h2">Your month, in the mail</h2>
            <p>
              An optional extra: each month, your orb painted onto a postcard and sent to you, or to
              someone you love.
            </p>
          </div>
        </section>

        {/* ---- try it now ---- */}
        <section id="try" className="lp-wrap lp-section lp-try">
          <h2 className="lp-h2">Can’t wait? Read your Bluesky aura.</h2>
          <p className="lp-sub">
            Until the app is out, Aurascope can read your public Bluesky posts and build you a feed from
            what you ask for.
          </p>
          <HandleField onSubmit={onStart} label="Your Bluesky handle" cta="Get my reading" />
          <p className="lp-note">
            Or{' '}
            <button type="button" className="linkish" onClick={onTable}>
              browse the table
            </button>
            , no handle needed.
          </p>
        </section>
      </main>

      <footer className="lp-wrap lp-foot">
        <span>Aurascope · aura.scope.cards</span>
        <span>Built on Bluesky’s open protocol</span>
      </footer>
    </div>
  );
}
