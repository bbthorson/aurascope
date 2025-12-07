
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
  const [isLoading, setIsLoading] = useState(true);
  const [vibeVector, setVibeVector] = useState<VibeVector | null>(null);
  const [archetype, setArchetype] = useState<string>('');

  useEffect(() => {
    // Ensure this only runs on the client
    if (typeof window !== 'undefined') {
      const storedVector = sessionStorage.getItem('vibeVector');
      const storedArchetype = sessionStorage.getItem('archetype');

      if (storedVector && storedArchetype) {
        try {
          setVibeVector(JSON.parse(storedVector));
          setArchetype(storedArchetype);
        } catch (e) {
          console.error('Failed to parse vibe vector from storage', e);
          router.replace('/calibration');
        }
      } else {
        // If there's no vector, user needs to calibrate
        router.replace('/calibration');
      }
      setIsLoading(false);
    }
  }, [router]);
  
  useEffect(() => {
    // Redirect to login if session is not available after initial check.
    if (!session) {
      const timer = setTimeout(() => {
        if (!session) {
          router.replace('/login');
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [session, router]);

  if (isLoading || !vibeVector) {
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
