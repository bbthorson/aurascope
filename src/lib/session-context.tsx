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
  logout: () => void;
};

const SessionContext = createContext<SessionContextType>({
  session: undefined,
  atp: agent,
  login: async () => {},
  logout: () => {},
});

export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | undefined>();

  const checkSession = useCallback(async () => {
    try {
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

  const login = async (creds: { identifier: string; password: string }) => {
    await agent.login(creds);
    setSession(agent.session);
  };

  const logout = () => {
    // NOTE: `agent.logout()` is not implemented in the API
    sessionStorage.removeItem('bsky-session');
    setSession(undefined);
  };

  const value = {
    session,
    atp: agent,
    login,
    logout,
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
