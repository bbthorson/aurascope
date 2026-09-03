import { useCallback, useEffect, useRef, useState } from 'react';
import { getFeed, getThread } from '../lib/bluesky';
import type { Card, FeedSource, Thread } from '../../shared/bluesky/types';

export type FeedState = {
  cards: Card[];
  status: 'loading' | 'ready' | 'error';
  error?: string;
  /** Threads keyed by root URI. Fetched only when a card is lifted. */
  threads: Record<string, Thread | undefined>;
  loadingThread?: string;
};

/**
 * One lane of the table.
 *
 * Threads are fetched lazily, on lift. Prefetching every thread in the feed
 * would be twenty requests to render a row nobody has opened — and it would
 * quietly make "going deeper" free, which is exactly the distinction the
 * two-axis layout exists to preserve.
 */
export function useFeed(source: FeedSource, limit = 12) {
  const [state, setState] = useState<FeedState>({
    cards: [],
    status: 'loading',
    threads: {},
  });

  const threadRequests = useRef(new Set<string>());

  useEffect(() => {
    const controller = new AbortController();
    threadRequests.current.clear();
    setState({ cards: [], status: 'loading', threads: {} });

    getFeed(source.uri, { limit, signal: controller.signal })
      .then((page) => {
        setState({ cards: page.cards, status: 'ready', threads: {} });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          cards: [],
          status: 'error',
          error: err instanceof Error ? err.message : 'Something went wrong.',
          threads: {},
        });
      });

    return () => controller.abort();
  }, [source.uri, limit]);

  const loadThread = useCallback((uri: string) => {
    if (threadRequests.current.has(uri)) return;
    threadRequests.current.add(uri);

    setState((prev) => ({ ...prev, loadingThread: uri }));

    getThread(uri)
      .then((thread) => {
        setState((prev) => ({
          ...prev,
          loadingThread: prev.loadingThread === uri ? undefined : prev.loadingThread,
          threads: { ...prev.threads, [uri]: thread ?? undefined },
        }));
      })
      .catch(() => {
        // A thread that will not load is not worth an error state on the whole
        // table. The card stays readable and the papers simply do not fan out.
        threadRequests.current.delete(uri);
        setState((prev) => ({
          ...prev,
          loadingThread: prev.loadingThread === uri ? undefined : prev.loadingThread,
        }));
      });
  }, []);

  return { ...state, loadThread };
}
