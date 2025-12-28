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
  login: (creds: { identifier: string; password: string }) => Promise<void>;
  oauthSignIn: (handle: string) => Promise<void>;
  finalizeOAuth: (params: URLSearchParams) => Promise<void>;
  logout: () => void;
};

const SessionContext = createContext<SessionContextType>({
  session: undefined,
  atp: agent,
  login: async () => {},
  oauthSignIn: async () => {},
  finalizeOAuth: async () => {},
  logout: () => {},
});

export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | undefined>();
  const [activeAgent, setActiveAgent] = useState<AtpAgent>(agent);

  const checkSession = useCallback(async () => {
    try {
      // 1. Try OAuth
      const oauthResult = await atpOauthInit();
      if (oauthResult?.session) {
        const newAgent = new AtpAgent(oauthResult.session);
        setActiveAgent(newAgent);
        if (newAgent.session) {
          setSession(newAgent.session as unknown as Session);
        }
        return;
      }

      // 2. Fallback to legacy App Password session
      const storedSession = sessionStorage.getItem('bsky-session');
      if (storedSession) {
        const sessionData = JSON.parse(storedSession);
        await agent.resumeSession(sessionData);
        setSession(agent.session);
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
      // The @atproto/api AtpAgent handles token refresh internally 
      // when initialized with an OAuthSession.
      // We just need to ensure our local 'session' state stays in sync
      // if the agent's session data changes.
      if (activeAgent.session) {
        setSession(activeAgent.session as unknown as Session);
      }
    };

    interval = setInterval(monitorSession, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, [activeAgent]);

  const login = async (creds: { identifier: string; password: string }) => {
    await agent.login(creds);
    setSession(agent.session);
  };

  const oauthSignIn = async (handle: string) => {
    await atpOauthSignIn(handle);
  };

  const finalizeOAuth = async (params: URLSearchParams) => {
    const client = await getOAuthClient();
    const { session: oauthSession } = await client.callback(params);
    if (oauthSession) {
      const newAgent = new AtpAgent(oauthSession);
      setActiveAgent(newAgent);
      // Construct a compatible session object for our legacy type if needed
      if (newAgent.session) {
        setSession(newAgent.session as unknown as Session);
      }
    }
  };

  const logout = () => {
    // NOTE: `agent.logout()` is not implemented in the API
    sessionStorage.removeItem('bsky-session');
    setSession(undefined);
  };

  const value = {
    session,
    atp: activeAgent,
    login,
    oauthSignIn,
    finalizeOAuth,
    logout,
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
