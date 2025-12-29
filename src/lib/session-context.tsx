'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { AtpAgent, AtpSessionData, AtpSessionEvent } from '@atproto/api';
import type { Session } from '@/types';
import { signIn as atpOauthSignIn, getOAuthClient, init as atpOauthInit, restore as atpOauthRestore } from '@/lib/atp-oauth';

const agent = new AtpAgent({
  service: 'https://bsky.social',
  persistSession: (evt: AtpSessionEvent, sess?: AtpSessionData) => {
    if (typeof window === 'undefined') return;
    if (evt === 'create' && sess) {
      sessionStorage.setItem('bsky-session', JSON.stringify(sess));
    } else if (evt === 'update' && sess) {
      sessionStorage.setItem('bsky-session', JSON.stringify(sess));
    } else if (evt === 'create-failed') {
      sessionStorage.removeItem('bsky-session');
    }
  },
});

type SessionContextType = {
  session: Session | undefined;
  atp: AtpAgent | undefined;
  oauthSignIn: (handle: string) => Promise<void>;
  finalizeOAuth: (params: URLSearchParams) => Promise<void>;
  logout: () => void;
};

const SessionContext = createContext<SessionContextType>({
  session: undefined,
  atp: agent,
  oauthSignIn: async () => { },
  finalizeOAuth: async () => { },
  logout: () => { },
});

export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | undefined>();
  const [activeAgent, setActiveAgent] = useState<AtpAgent>(agent);

  const checkSession = useCallback(async () => {
    try {
      // Try OAuth
      const oauthResult = await atpOauthInit();
      if (oauthResult?.session) {
        const newAgent = new AtpAgent(oauthResult.session as any);
        setActiveAgent(newAgent);
        if (newAgent.session) {
          setSession(newAgent.session as unknown as Session);
        }
      } else {
        setSession(undefined);
      }
    } catch (e) {
      console.error('Session check failed', e);
      setSession(undefined);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // OAuth Session Update Listener
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const monitorSession = async () => {
      if (activeAgent.session) {
        setSession(activeAgent.session as unknown as Session);
      }
    };

    interval = setInterval(monitorSession, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, [activeAgent]);

  const oauthSignIn = async (handle: string) => {
    await atpOauthSignIn(handle);
  };

  const finalizeOAuth = async (params: URLSearchParams) => {
    const client = await getOAuthClient();
    const { session: oauthSession } = await client.callback(params);
    if (oauthSession) {
      const newAgent = new AtpAgent(oauthSession as any);
      setActiveAgent(newAgent);
      if (newAgent.session) {
        setSession(newAgent.session as unknown as Session);
      }
    }
  };

  const logout = () => {
    // Note: OAuth logout should ideally notify the PDS but 
    // for now we just clear the local session.
    setSession(undefined);
  };

  const value = {
    session,
    atp: activeAgent,
    oauthSignIn,
    finalizeOAuth,
    logout,
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
