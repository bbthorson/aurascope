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
import { signIn as atpOauthSignIn, getOAuthClient, init as atpOauthInit, restore as atpOauthRestore, signOut as atpOauthSignOut } from '@/lib/atp-oauth';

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
  isLoading: boolean;
  oauthSignIn: (handle: string) => Promise<void>;
  finalizeOAuth: (params: URLSearchParams) => Promise<void>;
  logout: () => Promise<void>;
};

const SessionContext = createContext<SessionContextType>({
  session: undefined,
  atp: agent,
  isLoading: true,
  oauthSignIn: async () => { },
  finalizeOAuth: async () => { },
  logout: async () => { },
});

export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | undefined>();
  const [activeAgent, setActiveAgent] = useState<AtpAgent>(agent);
  const [isLoading, setIsLoading] = useState(true);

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
    } finally {
      setIsLoading(false);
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
    setIsLoading(true);
    try {
      const client = await getOAuthClient();
      const { session: oauthSession } = await client.callback(params);
      if (oauthSession) {
        const newAgent = new AtpAgent(oauthSession as any);
        setActiveAgent(newAgent);
        if (newAgent.session) {
          setSession(newAgent.session as unknown as Session);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    // Sentinel: Secure Logout Implementation
    // 1. Revoke OAuth token/session (prevents auto-login on refresh)
    if (session?.did) {
      await atpOauthSignOut(session.did);
    }

    // 2. Clear legacy/fallback session storage (Defense in Depth)
    // Even if we move away from sessionStorage, we must ensure old tokens are gone.
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('bsky-session');
    }

    // 3. Clear local React state
    setSession(undefined);
    // Reset agent to default (logged out) state
    setActiveAgent(agent);
  };

  const value = {
    session,
    atp: activeAgent,
    isLoading,
    oauthSignIn,
    finalizeOAuth,
    logout,
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
