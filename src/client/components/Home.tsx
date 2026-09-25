import { useCallback } from 'react';
import { Sheet } from './Sheet';
import { HandleField } from './HandleField';
import { AuraMark } from './AuraMark';
import { AuraSandbox } from './AuraSandbox';
import { PLANET_LABEL, PLANET_OFFER, PLANETS } from '../../shared/aura/supply-demand';
import { AXES, zeroAxes, type Axes } from '../../shared/aura/need';
import { POLES } from '../../shared/aura/ask';

/**
 * Three requests, printed, so the mark is legible before anyone has one of
 * their own. Real axis values run through the real ranking — these are what
 * those asks would actually produce, not drawings of them.
 */
const EXAMPLES: { axes: Axes; caption: string; note: string }[] = [
  {
    axes: { ...zeroAxes(), arousal: -72, demand: -34, valence: 18 },
    caption: 'Calmer, more restful things',
    note: 'Moon laid on full, Mars barely inked at the edge.',
  },
  {
    axes: { ...zeroAxes(), novelty: 64, demand: 52, arousal: -18 },
    caption: 'Stranger, more demanding things',
    note: 'Venus and Saturn heavy, Moon almost off the sheet. Hard but quiet — the ask nothing else serves.',
  },
  {
    axes: zeroAxes(),
    caption: 'Nothing in particular',
    note: 'Five plates, level. The unfiltered ordering is still an ordering.',
  },
];

/**
 * The front page.
 *
 * It has one job and one link out of it: say what this is, and hand the person
 * to the handle field. Everything on it obeys the same rules the flow does —
 * docs/onboarding.md principle 1 says every step returns something before it
 * asks for anything, and a front page is a step. So the arithmetic is printed
 * here in full, before anyone types anything, rather than promised.
 *
 * What it deliberately is not: a feature tour, a carousel, or a wall. The table
 * is reachable from here without a handle, because a client that hides real
 * content behind a form is the thing we are arguing against.
 */
export function Home({
  onStart,
  onTable,
}: {
  onStart: (raw: string) => void;
  onTable: () => void;
}) {
  const focusHandle = useCallback(() => {
    const input = document.querySelector<HTMLInputElement>('.hero-sheet .handle__input');
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  }, []);

  return (
    <div className="home">
      <header className="masthead wrap">
        <div className="broadsheet hero-sheet">
          <div className="folio">
            <span className="spec">aura.scope.cards</span>
            <span className="spec">A companion, not a replacement</span>
          </div>

          <h1 className="letterpress">
            Signal what you need. <em>Let feeds and friends respond.</em>
          </h1>

          <p className="masthead__lede">
            Aurascope turns your posting history into an intentional demand signal. Read where you
            are against your own baseline, tune what you want more or less of, and broadcast an open
            request — so custom feeds deliver the right writing, and friends in your network know
            what to create.
          </p>

          <div className="opening">
            <HandleField onSubmit={onStart} />
          </div>

          <p className="masthead__aside">
            Or <button className="linkish" onClick={onTable}>look at the table first</button> — the
            reading room is open to anyone, unauthenticated, no handle required.
          </p>
        </div>
      </header>

      <main className="wrap home__body">
        {/* ---- interactive sandbox ---- */}
        <AuraSandbox onFocusHandle={focusHandle} />

        {/* ---- what a reading looks like ---- */}
        <section className="band" aria-labelledby="marks">
          <h2 className="band__title" id="marks">
            What comes out
          </h2>
          <p className="band__lede">
            One mark, five plates — a ring for each category of writing the network offers, laid
            down as heavy as you are asking for it. It is the ranking itself, printed in real ink,
            not a picture drawn beside it.
          </p>

          <ul className="marks">
            {EXAMPLES.map((example, i) => (
              <li className="mark" key={example.caption}>
                <AuraMark axes={example.axes} seed={i + 2} className="aura--mark" />
                <h3 className="mark__caption">{example.caption}</h3>
                <p className="mark__note">{example.note}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ---- the network loop ---- */}
        <section className="band" aria-labelledby="loop">
          <h2 className="band__title" id="loop">
            How the network responds
          </h2>
          <p className="band__lede">
            Feeds supply algorithms. People supply each other. Aurascope connects both.
          </p>

          <div className="pair trio">
            <Sheet index={2} className="card--job">
              <div className="job">
                <span className="spec">01 &middot; Read</span>
                <h3>The mirror</h3>
                <p>
                  Your recent posts are measured against your own historical baseline — never a
                  population norm. Sustained deviation produces an honest starting observation of
                  what you appear to be needing right now.
                </p>
              </div>
            </Sheet>

            <Sheet index={5} className="card--job">
              <div className="job">
                <span className="spec">02 &middot; Ask</span>
                <h3>The signal</h3>
                <p>
                  Tune your dials and publish an open, perishable need record (<code>cards.scope.aura.need</code>).
                  It parameterizes a custom Bluesky feed you can pin, and creates a shareable ask
                  card so friends can see what you are craving.
                </p>
              </div>
            </Sheet>

            <Sheet index={8} className="card--job">
              <div className="job">
                <span className="spec">03 &middot; Answer</span>
                <h3>What to create</h3>
                <p>
                  When your connections use Aurascope, the system aggregates the collective appetite
                  of your circle. Creators get a real signal of what their audience needs — quieter
                  thoughts, harder problems, or stranger links.
                </p>
              </div>
            </Sheet>
          </div>
        </section>

        {/* ---- the flow ---- */}
        <section className="band" aria-labelledby="minutes">
          <h2 className="band__title" id="minutes">
            The first ten minutes
          </h2>
          <p className="band__lede">
            Four cards, visible before you begin. Every step returns something real before it asks
            you for anything.
          </p>

          <ol className="steps">
            <li className="step">
              <span className="step__no spec">01</span>
              <h3>Your handle</h3>
              <p>
                The only input required. Resolving it is also the start of signing in with ATProto OAuth,
                so it is never asked for twice — and it belongs to you, never an ad profile.
              </p>
            </li>
            <li className="step">
              <span className="step__no spec">02</span>
              <h3>A provisional reading</h3>
              <p>
                Computed from your public posts alone, so it prints <em>faint</em> — a first reading is
                genuinely provisional, and the ink density reflects that honesty. A plain sentence
                explains where it came from, with post counts shown so you can audit the calculation.
              </p>
            </li>
            <li className="step">
              <span className="step__no spec">03</span>
              <h3>Two dials</h3>
              <p>
                <strong>{POLES.arousal.title}</strong> and <strong>{POLES.demand.title}</strong>.
                Deliberately separated: this allows you to request hard-but-calm writing, which
                conventional algorithms collapse. Your explicit choice visibly overrides our initial
                estimate — we never silently average it back.
              </p>
            </li>
            <li className="step">
              <span className="step__no spec">04</span>
              <h3>Publish, pin, and leave</h3>
              <p>
                The request is written to your own repository and serves a custom feed. Success is an
                artifact you enjoy tomorrow morning in the client you already use. The reason to return
                is that your request expires — not that an app pinged you.
              </p>
            </li>
          </ol>
        </section>

        {/* ---- the arithmetic ---- */}
        <section className="band" aria-labelledby="arithmetic">
          <h2 className="band__title" id="arithmetic">
            The arithmetic, in public
          </h2>
          <p className="band__lede">
            Two vocabularies meet in exactly one table: what posts offer, and what you ask for.
            No black-box recommendation models run here — scoring is deterministic, inspectable,
            and governed by open keyword sets with a hard ceiling on what can be inferred.
          </p>

          <div className="join">
            <div className="join__side">
              <span className="spec">Supply &middot; what a card offers</span>
              <ul className="planets">
                {PLANETS.map((p) => (
                  <li key={p}>
                    <b>{PLANET_LABEL[p]}</b>
                    <span>
                      {AXES.filter((a) => Math.abs(PLANET_OFFER[p][a]) >= 40)
                        .map((a) =>
                          PLANET_OFFER[p][a] > 0
                            ? POLES[a].more.toLowerCase()
                            : POLES[a].less.toLowerCase(),
                        )
                        .join(', ') || 'nothing strongly'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="join__sign" aria-hidden="true">
              &times;
            </div>

            <div className="join__side">
              <span className="spec">Demand &middot; what you asked for</span>
              <ul className="planets">
                {AXES.map((a) => (
                  <li key={a}>
                    <b>{a}</b>
                    <span>
                      {POLES[a].less.toLowerCase()} &harr; {POLES[a].more.toLowerCase()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="band__foot">
            <code>need = &minus;(recent &minus; baseline) &times; gain</code>. Multiply the offer by the ask across
            each axis, sum the scores, and that is the entire ranking. Anyone can fetch the public
            posts and verify the math.
          </p>
        </section>

        {/* ---- the refusals ---- */}
        <section className="band" aria-labelledby="wont">
          <h2 className="band__title" id="wont">
            What it will not do
          </h2>
          <p className="band__lede">
            Every refusal is an architectural choice that protects your attention.
          </p>

          <ul className="refusals">
            <li>
              <b>It will not diagnose you.</b> We report what you appear to be{' '}
              <em>asking for</em> — never who you are or how you feel. We deliberately forfeit
              the viral lure of personality typing: the shareable artifact is the ask, not a verdict.
            </li>
            <li>
              <b>It will not chase you.</b> No push notifications, no email digests, no streaks. Being
              away simply allows your reading resolution to gently settle until you return.
            </li>
            <li>
              <b>It will not supply an endless stream.</b> Every view is a finite hand with a visible
              bottom. Feeds end. Nothing here rewards lingering longer than necessary.
            </li>
            <li>
              <b>It will not fake certainty.</b> A preliminary reading from public posts is floored low
              and printed faint, honoring how little is genuinely known. Every shift in the aura mark
              is accompanied by a sentence explaining it.
            </li>
            <li>
              <b>It will not trap your data.</b> There is no central user database. The calculation is
              a pure function over public data, run and discarded; what persists lives directly in your
              own ATProto personal data server, where you can modify or remove it at any time.
            </li>
          </ul>
        </section>

        {/* ---- protocol-native architecture ---- */}
        <section className="band" aria-labelledby="architecture">
          <h2 className="band__title" id="architecture">
            Protocol-native architecture
          </h2>
          <p className="band__lede">
            Built on open AT Protocol standards. Every component is decentralized,
            verifiable, and designed to preserve user sovereignty.
          </p>

          <ul className="architecture-grid">
            <li className="arch-item">
              <div className="arch-item__top">
                <span className="badge">Active</span>
                <span className="spec">Observation</span>
              </div>
              <h3>Baseline Reading</h3>
              <p>
                Calculates sustained deviations from your recent public posts in real time.
                Runs unauthenticated and persists nothing to remote servers.
              </p>
            </li>
            <li className="arch-item">
              <div className="arch-item__top">
                <span className="badge">Active</span>
                <span className="spec">Control</span>
              </div>
              <h3>Declared Overrides</h3>
              <p>
                Two physical dials put you in control. Your stated intent directly overrides
                algorithmic inference, visibly and permanently.
              </p>
            </li>
            <li className="arch-item">
              <div className="arch-item__top">
                <span className="badge">Active</span>
                <span className="spec">Surface</span>
              </div>
              <h3>The Reading Room</h3>
              <p>
                A tactile table of real Bluesky posts, screened on paper with real halftone dot
                geometry and individual deckle edges.
              </p>
            </li>
            <li className="arch-item">
              <div className="arch-item__top">
                <span className="badge">Standard</span>
                <span className="spec">Distribution</span>
              </div>
              <h3>Custom Feeds</h3>
              <p>
                Published as standard <code>app.bsky.feed.generator</code> endpoints that integrate
                natively into official and third-party Bluesky clients.
              </p>
            </li>
            <li className="arch-item">
              <div className="arch-item__top">
                <span className="badge">Standard</span>
                <span className="spec">Ownership</span>
              </div>
              <h3>Sovereign Storage</h3>
              <p>
                Need records are saved into your personal repository under <code>cards.scope.aura.need</code>,
                keeping data ownership entirely in your hands.
              </p>
            </li>
          </ul>
        </section>

        {/* ---- the field again ---- */}
        <section className="band band--close" aria-labelledby="begin">
          <h2 className="band__title" id="begin">
            Begin
          </h2>
          <p className="band__lede">
            It takes one field and about ten minutes, and it ends with you somewhere else.
          </p>
          <div className="opening opening--close">
            <HandleField onSubmit={onStart} cta="Print the reading" />
          </div>
        </section>
      </main>

      <footer className="wrap foot">
        <div className="folio">
          <span className="spec">Aurascope &middot; cards.scope.aura</span>
          <span className="spec">Grain, deckle, ply &amp; halftone rendered live</span>
        </div>
      </footer>
    </div>
  );
}
