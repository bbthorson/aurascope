import { Sheet } from './Sheet';
import { HandleField } from './HandleField';
import { AuraMark } from './AuraMark';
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
  return (
    <div className="home">
      <header className="masthead wrap">
        <div className="masthead__rule">
          <span className="spec">aura.scope.cards</span>
          <span className="spec">A companion, not a replacement</span>
        </div>

        <h1 className="letterpress">
          Every feed reads you. <em>This one prints what it read.</em>
        </h1>

        <p className="masthead__lede">
          Aurascope reads your public posts against <strong>your own baseline</strong> — never a
          population norm — and prints one card saying what you appear to be asking the network
          for. You correct it. What you land on becomes a feed you can pin in the client you
          already use, and then you leave.
        </p>

        <div className="opening">
          <HandleField onSubmit={onStart} />
        </div>

        <p className="masthead__aside">
          Or <button className="linkish" onClick={onTable}>look at the table first</button> — the
          reading room is open to anyone, unauthenticated, no handle required.
        </p>
      </header>

      <main className="wrap home__body">
        {/* ---- what a reading looks like ---- */}
        <section className="band" aria-labelledby="marks">
          <h2 className="band__title" id="marks">
            What comes out
          </h2>
          <p className="band__lede">
            One mark, five plates — a ring for each kind of thing the network has to send, laid
            down as heavy as you are asking for it. It is the ranking itself, printed, not a
            picture drawn beside it.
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

        {/* ---- the two jobs ---- */}
        <section className="band" aria-labelledby="jobs">
          <h2 className="band__title" id="jobs">
            Two jobs
          </h2>
          <p className="band__lede">
            Everything else waits. The first is a mirror; the second is a market.
          </p>

          <div className="pair">
            <Sheet index={2} className="card--job">
              <div className="job">
                <span className="spec">01 &middot; Read</span>
                <h3>What a good week looks like, for you</h3>
                <p>
                  Your recent posts are compared to the months behind them — the split is by your
                  median, so &ldquo;lately&rdquo; means a few days for a heavy poster and months for
                  a light one. Sustained deviation from your own baseline is what produces a
                  request. Nothing is compared to anyone else, which is what makes it structurally
                  incapable of telling you that you are abnormal.
                </p>
              </div>
            </Sheet>

            <Sheet index={5} className="card--job">
              <div className="job">
                <span className="spec">02 &middot; Ask</span>
                <h3>Ask the network for something else</h3>
                <p>
                  The request is a record in your own repo — <code>cards.scope.aura.need</code> —
                  and it is public, perishable and answerable. It ranks a feed you can pin, and it
                  is legible to anyone who wants to send you something that fits. It expires in 36
                  hours, because a stale request is misinformation.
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
            Four cards, and you can see all four from here. Every one of them gives you something
            before it asks you for anything.
          </p>

          <ol className="steps">
            <li className="step">
              <span className="step__no spec">01</span>
              <h3>Your handle</h3>
              <p>
                The only field. It is also the sign-in, so it is never asked for twice — and it is
                yours, never a stranger&rsquo;s.
              </p>
            </li>
            <li className="step">
              <span className="step__no spec">02</span>
              <h3>A faint reading</h3>
              <p>
                Printed from public posts alone, so it prints <em>faint</em> — a first reading is
                genuinely provisional, and the ink says so. One sentence explains where it came
                from, and the counts it ran on are shown so you can check the arithmetic.
              </p>
            </li>
            <li className="step">
              <span className="step__no spec">03</span>
              <h3>Two dials</h3>
              <p>
                <strong>{POLES.arousal.title}</strong> and <strong>{POLES.demand.title}</strong>.
                Kept apart on purpose: it is what lets you ask for hard-but-calm, which nothing
                currently serves. What you say overrides what we computed, visibly, and we never
                quietly average it back.
              </p>
            </li>
            <li className="step">
              <span className="step__no spec">04</span>
              <h3>Publish, pin, leave</h3>
              <p>
                The request goes to your repo and becomes a feed. Success is an artifact you see
                tomorrow morning in a client that isn&rsquo;t this one. The reason to come back is
                that the request lapses — not that we sent you something.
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
            Two vocabularies meet in exactly one table, and this is it. No model call runs
            anywhere on this path — the classifier is a regex pass over keyword lists, and that is
            a deliberate ceiling on how much can be claimed about anyone.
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
            <code>need = −(recent − baseline) × gain</code>. Multiply the offer by the ask on each
            axis, add it up, and that is the whole ranking. Anyone can refetch the same public
            posts and check it.
          </p>
        </section>

        {/* ---- the refusals ---- */}
        <section className="band" aria-labelledby="wont">
          <h2 className="band__title" id="wont">
            What it will not do
          </h2>
          <p className="band__lede">
            Each of these costs something, and each was chosen rather than overlooked.
          </p>

          <ul className="refusals">
            <li>
              <b>It will not tell you what you are.</b> We say what you appear to be{' '}
              <em>asking for</em> — never what you feel, or what you are like. That gives up the
              most viral mechanic in this category on purpose: the shareable thing here is the ask,
              not a verdict about you.
            </li>
            <li>
              <b>It will not chase you.</b> No push, no email, no streaks, no notifications of any
              kind. Being away lowers the resolution of your reading and does nothing else.
            </li>
            <li>
              <b>It will not run out of cards.</b> Every step is a finite hand you can see the
              bottom of. The feeds end. Nothing here gets better the longer you do it.
            </li>
            <li>
              <b>It will not print confidently.</b> A reading from public posts alone is capped
              low and rendered faint, because that is an honest picture of how little we know. Every
              move the aura makes carries one sentence explaining it.
            </li>
            <li>
              <b>It will not keep you.</b> There is no user store. The reading is a pure function
              of public data, computed and thrown away; what persists lives in your repo, on your
              PDS, where you can delete it without asking us.
            </li>
          </ul>
        </section>

        {/* ---- honest status ---- */}
        <section className="band" aria-labelledby="state">
          <h2 className="band__title" id="state">
            Where this actually is
          </h2>
          <p className="band__lede">
            Printed here rather than discovered later. The flow below runs today; the last step
            does not, and says so when you reach it.
          </p>

          <ul className="status">
            <li className="is-live">
              <span className="spec">Live</span> The reading — real posts, real arithmetic,
              unauthenticated, stored nowhere.
            </li>
            <li className="is-live">
              <span className="spec">Live</span> The dials, and your answer overriding ours.
            </li>
            <li className="is-live">
              <span className="spec">Live</span> The table — twelve cards of real Bluesky, printed
              on paper.
            </li>
            <li className="is-soon">
              <span className="spec">Not yet</span> Publishing the record. OAuth is scaffolded and
              not wired, so the last step hands you the record instead of writing it.
            </li>
            <li className="is-soon">
              <span className="spec">Not yet</span> Pinning the feed inside Bluesky — the generator
              records are not published, so the feed is servable but not yet findable there.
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
        <span className="spec">Aurascope</span>
        <span className="spec">Grain, deckle, ply &amp; halftone rendered live</span>
      </footer>
    </div>
  );
}
