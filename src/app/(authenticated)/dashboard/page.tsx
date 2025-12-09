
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
        <div className="flex h-screen w-full flex-col items-center justify-center gap-4 text-center">
            <Sparkles className="w-12 h-12 text-primary animate-spin-slow" />
            <h2 className="text-2xl font-serif italic text-primary">Aligning with the cosmos...</h2>
            <p className="text-stone-500">Please wait a moment while we prepare your dashboard.</p>
        </div>
    );
  }

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#FDFBF7] text-[#44403C] font-sans">
      <AuraBackground vibe={vibeVector} />
      <DashboardClient vibeVector={vibeVector} archetype={archetype} />
    </main>
  );
}

export default function DashboardPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center text-primary bg-background">Loading the cosmos...</div>}>
            <Dashboard />
        </Suspense>
    )
}
