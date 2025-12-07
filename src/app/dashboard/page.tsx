
import { Suspense } from 'react';
import type { VibeVector } from '@/types';
import { FEED_DATA } from '@/lib/feed-data';
import DashboardClient from '@/components/dashboard/DashboardClient';
import AuraBackground from '@/components/dashboard/AuraBackground';

export default async function DashboardPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const vectorString = searchParams.vector as string;
  const archetype = searchParams.archetype as string || "Your Archetype";
  let vibeVector: VibeVector;

  try {
    if (!vectorString) {
      throw new Error('No vibe vector provided in URL.');
    }
    vibeVector = JSON.parse(decodeURIComponent(vectorString));
  } catch (error) {
    console.error('Invalid vibe vector in URL, using default.', error);
    vibeVector = { mars: 0.5, venus: 0.5, mercury: 0.5, moon: 0.5, saturn: 0.5 };
  }
  
  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#FDFBF7] text-[#44403C] font-sans">
      <AuraBackground vibe={vibeVector} />
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-primary">Loading the cosmos...</div>}>
        <DashboardClient vibeVector={vibeVector} feedPosts={FEED_DATA} archetype={decodeURIComponent(archetype)} />
      </Suspense>
    </main>
  );
}
