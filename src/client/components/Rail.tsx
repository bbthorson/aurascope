import { useCallback, useEffect, useRef, useState } from 'react';
import { Sheet } from './Sheet';
import { Plate } from './Plate';
import type { Card, Thread } from '../../shared/bluesky/types';

/**
 * Breadth reads across, depth reads down.
 *
 * On every other client, reading more and reading deeper are the same flick, so
 * the interface cannot tell someone going deep from someone going numb. Two
 * axes means depth costs a different motion than breadth.
 *
 * Reply count is the stack of paper edges, not a badge — a hundred-reply pileup
 * should look like what it is.
 */
export function Rail({
  cards,
  threads,
  loadingThread,
  onLift,
  onSetDown,
}: {
  cards: Card[];
  threads: Record<string, Thread | undefined>;
  loadingThread?: string;
  onLift: (uri: string) => void;
  onSetDown: (uri: string) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [at, setAt] = useState(0);

  const lift = useCallback(
    (uri: string, index: number) => {
      setOpen((prev) => new Set(prev).add(uri));
      onLift(uri);
      // Bring the column with you. Papers fanning out below a card that is
      // half off-screen is the one way this layout can feel broken.
      const col = railRef.current?.children[index] as HTMLElement | undefined;
      col?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
    },
    [onLift],
  );

  const setDown = useCallback(
    (uri: string) => {
      setOpen((prev) => {
        const next = new Set(prev);
        next.delete(uri);
        return next;
      });
      onSetDown(uri);
    },
    [onSetDown],
  );

  const go = useCallback(
    (i: number) => {
      const rail = railRef.current;
      if (!rail) return;
      const clamped = Math.max(0, Math.min(cards.length - 1, i));
      const col = rail.children[clamped] as HTMLElement | undefined;
      col?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
      setAt(clamped);
    },
    [cards.length],
  );

  // Horizontal scroll is weak on desktop — no horizontal wheel on most mice and
  // shift+wheel is obscure. Keys and the explicit controls are load-bearing.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(at + 1);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(at - 1);
    }
  };

  // Keep the counter honest when swiped directly rather than driven.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let timer: number;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const left = rail.getBoundingClientRect().left;
        let best = 0;
        let bestD = Infinity;
        Array.from(rail.children).forEach((c, i) => {
          const d = Math.abs((c as HTMLElement).getBoundingClientRect().left - left - 24);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        setAt(best);
      }, 90);
    };
    rail.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      rail.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section aria-labelledby="rail-h">
      <div className="wrap railhead">
        <h2 id="rail-h">On the table</h2>
        <div className="railnav">
          <span className="spec">
            {cards.length === 0 ? '—' : `${at + 1} / ${cards.length}`}
          </span>
          <button className="btn" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous conversation">
            &larr;
          </button>
          <button
            className="btn"
            onClick={() => go(at + 1)}
            disabled={at >= cards.length - 1}
            aria-label="Next conversation"
          >
            &rarr;
          </button>
        </div>
      </div>

      <div
        className="rail"
        ref={railRef}
        tabIndex={0}
        role="region"
        aria-label="Conversations. Use left and right arrow keys to move between them."
        onKeyDown={onKeyDown}
      >
        {cards.map((card, i) => {
          const isOpen = open.has(card.uri);
          const thread = threads[card.uri];
          const isLoading = loadingThread === card.uri;

          return (
            <div className={`column${isOpen ? ' is-open' : ''}`} key={card.uri}>
              <Sheet index={i} className="card printed">
                <div className="card__body">
                  <div className="card__top">
                    <div className="monogram">{card.author.initial}</div>
                    <div className="card__who">
                      <div className="card__name letterpress">
                        {card.author.displayName || card.author.handle}
                      </div>
                      <div className="card__handle">{card.author.handle}</div>
                    </div>
                  </div>

                  {card.text && <p className="card__text letterpress">{card.text}</p>}
                  {card.image && <Plate image={card.image} />}

                  <div className="card__foot">
                    <span className="settled">
                      {new Date(card.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                </div>
              </Sheet>

              {card.replyCount === 0 ? (
                <div className="edges edges--none">No replies</div>
              ) : !isOpen ? (
                <button
                  className="edges"
                  onClick={() => lift(card.uri, i)}
                  aria-expanded={false}
                  aria-label={`Lift this card to read ${card.replyCount} ${
                    card.replyCount === 1 ? 'reply' : 'replies'
                  }`}
                >
                  {/* One visible edge per reply, capped — past a dozen sheets the
                      stack stops reading as a count and starts reading as a wall. */}
                  {Array.from({ length: Math.min(card.replyCount, 12) }, (_, e) => (
                    <i key={e} style={{ width: `${96 - e * 3.5}%` }} />
                  ))}
                  <span className="edges__hint">{card.replyCount} underneath &middot; lift</span>
                </button>
              ) : (
                <div className="replies">
                  {isLoading && !thread && <div className="replies__note">Fanning out&hellip;</div>}
                  {!isLoading && thread?.replies.length === 0 && (
                    <div className="replies__note">Nothing underneath after all.</div>
                  )}
                  {thread?.replies.map((r) => (
                    <div
                      className={`reply${r.depth > 1 ? ' reply--deep' : ''}`}
                      key={r.uri}
                      style={{ marginLeft: r.depth > 1 ? (r.depth - 1) * 18 : undefined }}
                    >
                      <div className="mottle" />
                      <div className="grain" />
                      <div className="reply__who">
                        <span className="reply__name letterpress">
                          {r.author.displayName || r.author.handle}
                        </span>
                        <span className="reply__handle">{r.author.handle}</span>
                      </div>
                      {r.text && <p className="reply__text letterpress">{r.text}</p>}
                    </div>
                  ))}
                  <button className="closer" onClick={() => setDown(card.uri)}>
                    Set the card back down
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
