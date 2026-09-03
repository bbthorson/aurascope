import { useCallback, useEffect, useRef, useState } from 'react';
import { Sheet } from './Sheet';
import type { Thread } from '../types';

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
  threads,
  onOpen,
  onSetDown,
}: {
  threads: Thread[];
  onOpen: (uri: string) => void;
  onSetDown: (uri: string) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [at, setAt] = useState(0);

  const lift = useCallback(
    (uri: string) => {
      setOpen((prev) => new Set(prev).add(uri));
      onOpen(uri);
    },
    [onOpen],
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
      const clamped = Math.max(0, Math.min(threads.length - 1, i));
      const col = rail.children[clamped] as HTMLElement | undefined;
      col?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
      setAt(clamped);
    },
    [threads.length],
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
            {at + 1} / {threads.length}
          </span>
          <button className="btn" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous conversation">
            &larr;
          </button>
          <button
            className="btn"
            onClick={() => go(at + 1)}
            disabled={at === threads.length - 1}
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
        {threads.map((t, i) => {
          const isOpen = open.has(t.uri);
          return (
            <div className={`column${isOpen ? ' is-open' : ''}`} key={t.uri}>
              <Sheet index={i} className="card printed">
                <div className="card__body">
                  <div className="card__top">
                    <div className="monogram">{t.name.charAt(0)}</div>
                    <div className="card__who">
                      <div className="card__name letterpress">{t.name}</div>
                      <div className="card__handle">{t.handle}</div>
                    </div>
                    <div className="stamp">{t.stamp}</div>
                  </div>

                  <p className="card__text letterpress">{t.text}</p>

                  <div className="card__foot">
                    <span className="tally">
                      <b>{t.kept}</b>
                      <span>kept</span>
                    </span>
                    <span className="tally">
                      <b>{t.returned}</b>
                      <span>returned</span>
                    </span>
                    <span className="settled">Settled 06:00</span>
                  </div>
                </div>
              </Sheet>

              {t.replies.length === 0 ? (
                <div className="edges edges--none">No replies</div>
              ) : !isOpen ? (
                <button
                  className="edges"
                  onClick={() => lift(t.uri)}
                  aria-expanded={false}
                  aria-label={`Lift this card to read ${t.replies.length} ${
                    t.replies.length === 1 ? 'reply' : 'replies'
                  }`}
                >
                  {t.replies.map((r, e) => (
                    <i key={r.uri} style={{ width: `${96 - e * 3.5}%` }} />
                  ))}
                  <span className="edges__hint">{t.replies.length} underneath &middot; lift</span>
                </button>
              ) : (
                <div className="replies">
                  {t.replies.map((r) => (
                    <div className={`reply${r.deep ? ' reply--deep' : ''}`} key={r.uri}>
                      <div className="mottle" />
                      <div className="grain" />
                      <div className="reply__who">
                        <span className="reply__name letterpress">{r.name}</span>
                        <span className="reply__handle">{r.handle}</span>
                      </div>
                      <p className="reply__text letterpress">{r.text}</p>
                    </div>
                  ))}
                  <button className="closer" onClick={() => setDown(t.uri)}>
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
