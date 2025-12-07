
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AtpSession, AtpSessionEvent, AtpAgent } from '@atproto/api';
import { getOAuthClient } from '@/lib/bsky-oauth';
import type { Session } from '@/types';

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
    const oauthClient = getOAuthClient();

    const updateSession = async () => {
      const currentSession = await oauthClient.getSession();
      setSession(currentSession ?? undefined);
    };

    // an event is emitted by the client when the session changes
    oauthClient.events.on('session', updateSession);

    // initial check
    updateSession();

    return () => {
      oauthClient.events.off('session', updateSession);
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setAtp(undefined);
      return;
    }

    const atp = new AtpAgent({ service: 'https://bsky.social' });
    atp.resumeSession(session);
    setAtp(atp);
  }, [session]);

  return (
    <SessionContext.Provider value={{ session, atp }}>
      {children}
    </SessionContext.Provider>
  );
}
