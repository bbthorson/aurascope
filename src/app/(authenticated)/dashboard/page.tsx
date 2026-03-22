
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { VibeVector } from '@/types';
import DashboardClient from '@/components/dashboard/DashboardClient';
import AuraBackground from '@/components/dashboard/AuraBackground';
import { useSession } from '@/lib/session-context';
import { readVibeVector, writeVibeVector } from '@/lib/lexicon-client';
import { Sparkles } from 'lucide-react';

function Dashboard() {
  const router = useRouter();
  const { session, agent } = useSession();
  const [vibeVector, setVibeVector] = useState<VibeVector | null>(null);
  const [archetype, setArchetype] = useState<string>('');

  useEffect(() => {
    if (session === undefined) return;
    if (!session) { router.replace('/login'); return; }

    async function loadVibeVector() {
      // Try sessionStorage first (freshly calibrated)
      const storedVector = sessionStorage.getItem('vibeVector');
      const storedArchetype = sessionStorage.getItem('archetype');

      if (storedVector && storedArchetype) {
        try {
          const parsed = JSON.parse(storedVector);
          setVibeVector(parsed);
          setArchetype(storedArchetype);
          // Persist to PDS in background
          if (agent) {
            writeVibeVector(agent, parsed).catch(() => {});
          }
          return;
        } catch (e) {
          console.error('Failed to parse vibe vector from storage', e);
        }
      }

      // Fall back to PDS record
      if (agent && session) {
        const pdsVibe = await readVibeVector(agent, session.did);
        if (pdsVibe) {
          setVibeVector(pdsVibe);
          setArchetype(sessionStorage.getItem('archetype') || 'Cosmic Wanderer');
          // Sync back to sessionStorage for other components
          sessionStorage.setItem('vibeVector', JSON.stringify(pdsVibe));
          return;
        }
      }

      // No vibe vector anywhere — needs calibration
      router.replace('/calibration');
    }

    loadVibeVector();
  }, [session, agent, router]);


  if (!vibeVector) {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background text-center text-foreground">
            <Sparkles className="w-12 h-12 text-accent animate-spin-slow" />
            <h2 className="text-2xl font-serif italic text-foreground">Aligning with the cosmos...</h2>
            <p className="text-muted-foreground">Please wait a moment while we prepare your dashboard.</p>
        </div>
    );
  }

  return (
    <main className="relative w-full overflow-x-hidden">
      <AuraBackground vibe={vibeVector} />
      <DashboardClient vibeVector={vibeVector} archetype={archetype} />
    </main>
  );
}

export default function DashboardPage() {
    return (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center bg-background text-foreground">Loading the cosmos...</div>}>
            <Dashboard />
        </Suspense>
    )
}
