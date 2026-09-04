import { useCallback, useEffect, useState } from 'react';
import { parseRoute, pathFor, type Route, type RouteName } from '../lib/route';

/**
 * Three surfaces and the History API. No router dependency: this is three
 * paths, and a route table small enough to read is worth more than one that
 * could grow.
 */
export function useRoute(): { route: Route; navigate: (name: RouteName) => void } {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((name: RouteName) => {
    const path = pathFor(name);
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
    setRoute({ name });
    window.scrollTo({ top: 0 });
  }, []);

  return { route, navigate };
}
