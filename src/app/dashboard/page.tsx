
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { VibeVector } from '@/types';
import { FEED_DATA } from '@/lib/feed-data';
import DashboardClient from '@/components/dashboard/DashboardClient';
import AuraBackground from '@/components/dashboard/AuraBackground';
import { useSession } from '@/lib/session-context';

export default function DashboardPage() {
  const router = useRouter();
  const { session } = useSession();
  const [checkingSession, setCheckingSession] = useState(true);
  const [vibeVector, setVibeVector] = useState<VibeVector | null>(null);
  const [archetype, setArchetype] = useState<string>('');

  useEffect(() => {
    // This effect handles both session and vibe vector checks to prevent race conditions.
    if (session === undefined) {
      // Session is still loading, do nothing yet.
      return;
    }

    if (!session) {
      // If session is null after loading, redirect to login.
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
    setCheckingSession(false);
  }, [session, router]);


  if (checkingSession || !vibeVector) {
    return <div className="flex h-screen items-center justify-center text-primary bg-background">Loading the cosmos...</div>;
  }

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#FDFBF7] text-[#44403C] font-sans">
      <AuraBackground vibe={vibeVector} />
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-primary">Loading the cosmos...</div>}>
        <DashboardClient vibeVector={vibeVector} feedPosts={FEED_DATA} archetype={archetype} />
      </Suspense>
    </main>
  );
}
