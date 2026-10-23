import { Home } from './components/Home';
import { Onboarding } from './components/Onboarding';
import { Table } from './components/Table';
import { FeedWeek } from './components/FeedWeek';
import { useRoute } from './hooks/useRoute';

/**
 * Four surfaces.
 *
 *   /        the front page — paint your aura, then the app
 *   /read    the Bluesky reading — a reading, two dials, an ask
 *   /table   the reading room — real cards, no handle required
 *   /week    your own feed, painted — signed in, read on this device
 *
 * The front page is about the app (docs/app.md); the Bluesky surfaces are
 * reachable from its last step, as what Aurascope can also be.
 */
export function App() {
  const { route, navigate } = useRoute();

  if (route.name === 'read') {
    return <Onboarding onTable={() => navigate('table')} onHome={() => navigate('home')} />;
  }

  if (route.name === 'week') {
    return <FeedWeek onHome={() => navigate('home')} />;
  }

  if (route.name === 'table') {
    return <Table onHome={() => navigate('home')} onRead={() => navigate('read')} />;
  }

  return <Home onRead={() => navigate('read')} onTable={() => navigate('table')} onWeek={() => navigate('week')} />;
}
