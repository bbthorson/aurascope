
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { VibeVector } from '@/types';
import DashboardClient from '@/components/dashboard/DashboardClient';
import AuraBackground from '@/components/dashboard/AuraBackground';
import { useSession } from '@/lib/session-context';
import { Sparkles } from 'lucide-react';

function Dashboard() {
  const router = useRouter();
  const { session } = useSession();
  const [vibeVector, setVibeVector] = useState<VibeVector | null>(null);
  const [archetype, setArchetype] = useState<string>('');

  useEffect(() => {
    // Session is still loading, wait.
    if (session === undefined) {
      return;
    }

    // If session is loaded and is null, user is not logged in.
    if (!session) {
      router.replace('/login');
      return;
    }
    
    // If we have a session, check for the vibe vector.
    const storedVector = sessionStorage.getItem('vibeVector');
    const storedArchetype = sessionStorage.getItem('archetype');

    if (storedVector && storedArchetype) {
      try {
        setVibeVector(JSON.parse(storedVector));
        setArchetype(storedArchetype);
      } catch (e) {
        console.error('Failed to parse vibe vector from storage', e);
        // Data is corrupted, force recalibration.
        router.replace('/calibration');
        return;
      }
    } else {
      // If there's a session but no vector, user needs to calibrate.
      router.replace('/calibration');
      return;
    }
  }, [session, router]);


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
