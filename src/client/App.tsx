import { useCallback, useState } from 'react';
import { Home } from './components/Home';
import { Onboarding } from './components/Onboarding';
import { Table } from './components/Table';
import { useRoute } from './hooks/useRoute';

/**
 * Three surfaces.
 *
 *   /        the front page — what this is, and the one field
 *   /read    the flow — a reading, two dials, an ask
 *   /table   the reading room — real cards, no handle required
 *
 * The front page is the front page because docs/onboarding.md amends the
 * original sequencing: the table is a reading room, not a feed, and "it simply
 * is not where anyone spends their hour". Landing straight on it left the
 * product unexplained and the flow unreachable.
 *
 * The handle typed on the front page is handed to the flow in memory rather
 * than through the URL — it is the person's own, and a shareable /read?handle=
 * is an invitation to run readings on other people (open #5).
 */
export function App() {
  const { route, navigate } = useRoute();
  const [actor, setActor] = useState<string | undefined>();

  const start = useCallback(
    (raw: string) => {
      setActor(raw);
      navigate('read');
    },
    [navigate],
  );

  if (route.name === 'read') {
    return (
      <Onboarding
        initialActor={actor}
        onTable={() => navigate('table')}
        onHome={() => navigate('home')}
      />
    );
  }

  if (route.name === 'table') {
    return <Table onHome={() => navigate('home')} onRead={() => navigate('read')} />;
  }

  return <Home onStart={start} onTable={() => navigate('table')} />;
}
