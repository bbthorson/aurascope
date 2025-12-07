
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AtpAgent, AtpSessionData, AtpSessionEvent } from '@atproto/api';
import { OAuthClient } from '@atproto/oauth-client';
import type { Session } from '@/types';
import { CLIENT_ID } from './bsky-oauth';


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
    const oauthClient = new OAuthClient({
      pdsUrl: 'https://bsky.social',
      clientMetadata: {
        client_id: CLIENT_ID,
        redirect_uris: [`${window.location.origin}/auth/callback`],
        client_name: 'Aurascopes',
        logo_uri: `${window.location.origin}/logo.png`,
        token_endpoint_auth_method: 'none',
      },
    });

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
