
'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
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

  const updateSession = useCallback(async () => {
    // This function will be called by the event listener.
    // It needs to create its own client instance.
    try {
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
        const currentSession = await oauthClient.getSession();
        setSession(currentSession ?? undefined);
    } catch (error) {
      console.error('Failed to get session:', error);
    }
  }, []);


  useEffect(() => {
    // The OAuthClient must be created here, inside useEffect, to ensure it only runs on the client.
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
    
    const sessionSubscription = oauthClient.events.on('session', updateSession);

    // Initial check
    updateSession();

    return () => {
      sessionSubscription.remove();
    };
  }, [updateSession]);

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
