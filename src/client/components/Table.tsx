import { useCallback, useMemo, useRef, useState } from 'react';
import { Rail } from './Rail';
import { Ledger } from './Ledger';
import { useFeed } from '../hooks/useFeed';
import { DEFAULT_FEED, SELECTABLE_FEEDS } from '../../shared/bluesky/feeds';
import {
  plateInk,
  saturation,
  plateNote,
  plateState,
  type SessionRead,
} from '../../shared/aura/saturation';

/**
 * The table — a reading room, not a feed.
 *
 * docs/onboarding.md is explicit that this is not where anyone spends their
 * hour: the front page explains the product, the flow produces an artifact, and
 * this is the room you can look at without any of it. It is reachable
 * unauthenticated and needs no handle.
 *
 * There is no card cap. You may read as many as you like — the plate just
 * stops printing well. See src/shared/aura/saturation.ts for why that is a
 * better mechanism than a wall, and note that reading *slowly* keeps the ink
 * wet however many cards you get through. Volume is not the thing being
 * discouraged; shallowness is.
 */
export function Table({ onHome, onRead }: { onHome: () => void; onRead: () => void }) {
  const [source, setSource] = useState(DEFAULT_FEED);
  const { cards, status, error, threads, loadingThread, loadThread } = useFeed(source);

  const [reads, setReads] = useState<SessionRead[]>([]);
  const openedAt = useRef<Map<string, number>>(new Map());

  const sat = useMemo(() => saturation(reads), [reads]);

  // Resolution is a placeholder until the aura model is wired to real history —
  // a new reader genuinely does not have a well-founded aura yet. It drives the
  // aura's own display only, never the cards.
  const resolution = 42;
  const density = plateInk(sat);

  const onLift = useCallback(
    (uri: string) => {
      if (!openedAt.current.has(uri)) openedAt.current.set(uri, Date.now());
      loadThread(uri);
    },
    [loadThread],
  );

  const onSetDown = useCallback((uri: string) => {
    const started = openedAt.current.get(uri);
    if (!started) return;
    openedAt.current.delete(uri);
    setReads((prev) => [...prev, { at: Date.now(), dwellMs: Date.now() - started }]);
  }, []);

  return (
    <div style={{ '--ink-density': density } as React.CSSProperties}>
      <header className="masthead wrap">
        <div className="masthead__rule">
          <button className="linkish spec" onClick={onHome}>
            &larr; aura.scope.cards
          </button>
          <button className="linkish spec" onClick={onRead}>
            Your reading &rarr;
          </button>
          <span className="spec">{plateState(sat)}</span>
        </div>
        <h1 className="letterpress">
          Breadth reads across. <em>Depth reads down.</em>
        </h1>
        <p className="masthead__lede">
          Conversations run along the table. A thread runs into it — lift a card and the papers
          underneath fan out. This room asks nothing of you;{' '}
          <button className="linkish" onClick={onRead}>
            the reading
          </button>{' '}
          is where you get something back.
        </p>
      </header>

      <main className="wrap table-head">
        <Ledger
          saturation={sat}
          resolution={resolution}
          cardsRead={reads.length}
          note={plateNote(sat, reads)}
        />

        {SELECTABLE_FEEDS.length > 1 && (
          <nav className="lanes" aria-label="Feeds">
            {SELECTABLE_FEEDS.map((f) => (
              <button
                key={f.id}
                className={`btn${f.id === source.id ? ' is-on' : ''}`}
                onClick={() => setSource(f)}
                aria-pressed={f.id === source.id}
              >
                {f.label}
              </button>
            ))}
          </nav>
        )}
      </main>

      {status === 'loading' && (
        <div className="wrap state">
          <p className="state__line">Setting out the cards&hellip;</p>
        </div>
      )}

      {status === 'error' && (
        <div className="wrap state">
          <p className="state__line">The table is empty.</p>
          <p className="state__note">{error}</p>
        </div>
      )}

      {status === 'ready' && cards.length === 0 && (
        <div className="wrap state">
          <p className="state__line">Nothing on the table.</p>
          <p className="state__note">This feed returned no cards worth printing.</p>
        </div>
      )}

      {status === 'ready' && cards.length > 0 && (
        <Rail
          cards={cards}
          threads={threads}
          loadingThread={loadingThread}
          onLift={onLift}
          onSetDown={onSetDown}
        />
      )}

      <footer className="wrap foot">
        <span className="spec">Aurascope</span>
        <span className="spec">Grain, deckle, ply &amp; halftone rendered live</span>
      </footer>
    </div>
  );
}
