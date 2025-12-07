
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AtpAgent } from '@atproto/api';
import { getOAuthClient } from '@/lib/bsky-oauth';
import type { Session } from '@/types';
import type { OAuthClient } from '@atproto/oauth-client';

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
  const [oauthClient, setOAuthClient] = useState<OAuthClient | null>(null);

  useEffect(() => {
    // Initialize the client only on the client-side
    setOAuthClient(getOAuthClient());
  }, []);

  useEffect(() => {
    if (!oauthClient) return;

    const updateSession = async () => {
      const currentSession = await oauthClient.getSession();
      setSession(currentSession ?? undefined);
    };

    // an event is emitted by the client when the session changes
    const sessionSubscription = oauthClient.events.on('session', updateSession);

    // initial check
    updateSession();

    return () => {
      sessionSubscription.remove();
    };
  }, [oauthClient]);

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
