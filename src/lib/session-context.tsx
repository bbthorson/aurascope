'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { Agent } from '@atproto/api';
import { getOAuthClient } from '@/lib/atp-oauth';

export type SessionInfo = {
  did: string;
  handle: string;
};

type SessionContextType = {
  session: SessionInfo | undefined;
  agent: Agent | undefined;
  oauthSignIn: (handle: string) => Promise<void>;
  handleOAuthCallback: (params: URLSearchParams) => Promise<void>;
  logout: () => Promise<void>;
};

const SessionContext = createContext<SessionContextType>({
  session: undefined,
  agent: undefined,
  oauthSignIn: async () => {},
  handleOAuthCallback: async () => {},
  logout: async () => {},
});

export const useSession = () => useContext(SessionContext);

async function resolveSession(agent: Agent): Promise<SessionInfo | undefined> {
  const did = agent.did;
  if (!did) return undefined;
  try {
    const { data } = await agent.getProfile({ actor: did });
    return { did, handle: data.handle };
  } catch {
    // Fallback to DID if profile fetch fails
    return { did, handle: did };
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionInfo | undefined>();
  const [agent, setAgent] = useState<Agent | undefined>();

  // Restore existing session on mount
  const restoreSession = useCallback(async () => {
    try {
      const client = await getOAuthClient();
      const result = await client.init();
      if (result) {
        const newAgent = new Agent(result.session);
        setAgent(newAgent);
        setSession(await resolveSession(newAgent));
      }
    } catch (e) {
      console.error('Session restore failed', e);
      setSession(undefined);
      setAgent(undefined);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const oauthSignIn = useCallback(async (handle: string) => {
    const client = await getOAuthClient();
    await client.signIn(handle, {
      state: crypto.randomUUID(),
    });
  }, []);

  const handleOAuthCallback = useCallback(async (params: URLSearchParams) => {
    const client = await getOAuthClient();
    const { session: oauthSession } = await client.initCallback(params);
    const newAgent = new Agent(oauthSession);
    setAgent(newAgent);
    setSession(await resolveSession(newAgent));
  }, []);

  const logout = useCallback(async () => {
    if (session?.did) {
      try {
        const client = await getOAuthClient();
        await client.revoke(session.did);
      } catch (err) {
        console.warn('Failed to revoke OAuth session:', err);
      }
    }
    setSession(undefined);
    setAgent(undefined);
  }, [session?.did]);

  return (
    <SessionContext.Provider
      value={{ session, agent, oauthSignIn, handleOAuthCallback, logout }}
    >
      {children}
    </SessionContext.Provider>
  );
}
