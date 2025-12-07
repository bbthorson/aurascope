
'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AtpAgent, AtpSessionData } from '@atproto/api';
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
    try {
        const { OAuthClient } = await import('@atproto/oauth-client');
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
      setSession(undefined);
    }
  }, []);


  useEffect(() => {
    // Initial check for session on component mount
    updateSession();
  }, [updateSession]);

  useEffect(() => {
    if (!session) {
      setAtp(undefined);
      return;
    }

    const agent = new AtpAgent({ service: 'https://bsky.social' });
    agent.resumeSession(session);
    setAtp(agent);
    
    const setupListener = async () => {
        const { OAuthClient } = await import('@atproto/oauth-client');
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

        return () => {
            sessionSubscription.remove();
        };
    }

    const removeListener = setupListener();

    return () => {
        removeListener.then(fn => fn());
    };

  }, [session, updateSession]);

  return (
    <SessionContext.Provider value={{ session, atp }}>
      {children}
    </SessionContext.Provider>
  );
}
