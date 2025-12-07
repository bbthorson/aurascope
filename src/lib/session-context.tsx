
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AtpAgent } from '@atproto/api';
import type { Session } from '@/types';
import { oauthClient } from './bsky-oauth';

type SessionContextType = {
  session: Session | undefined;
  atp: AtpAgent | undefined;
};

const SessionContext = createContext<SessionContextType>({
  session: undefined,
  atp: undefined,
});

export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | undefined>();
  const [atp, setAtp] = useState<AtpAgent | undefined>();

  useEffect(() => {
    const updateSession = async () => {
      try {
        const currentSession = await oauthClient.getSession();
        setSession(currentSession ?? undefined);
      } catch (error) {
        console.error('Failed to get session:', error);
      }
    };

    // an event is emitted by the client when the session changes
    const sessionSubscription = oauthClient.events.on('session', updateSession);

    // initial check
    updateSession();

    return () => {
      sessionSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setAtp(undefined);
      return;
    }

    const agent = new AtpAgent({ service: 'https://bsky.social' });
    agent.resumeSession(session);
    setAtp(agent);
  }, [session]);

  return (
    <SessionContext.Provider value={{ session, atp }}>
      {children}
    </SessionContext.Provider>
  );
}
