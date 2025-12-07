
import { Suspense } from 'react';
import type { VibeVector } from '@/types';
import { mockPosts } from '@/lib/mock-data';
import { FEED_DATA } from '@/lib/feed-data';
import { matchUserProfilesWithPosts } from '@/ai/flows/match-user-profiles-with-posts';
import DashboardClient from '@/components/dashboard/DashboardClient';
import AuraBackground from '@/components/dashboard/AuraBackground';

export default async function DashboardPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const vectorString = searchParams.vector as string;
  const archetype = searchParams.archetype as string || "Your Archetype";
  let vibeVector: VibeVector;
  // Default to showing 3 posts.
  let readingPosts = mockPosts.sort((a, b) => b.vibe_score - a.vibe_score).slice(0, 3); 

  try {
    if (!vectorString) {
      throw new Error('No vibe vector provided in URL.');
    }
    vibeVector = JSON.parse(decodeURIComponent(vectorString));
  } catch (error) {
    console.error('Invalid vibe vector in URL, using default.', error);
    vibeVector = { mars: 0.5, venus: 0.5, mercury: 0.5, moon: 0.5, saturn: 0.5 };
  }

  try {
    const matchedPosts = await matchUserProfilesWithPosts({
      userVibeVector: vibeVector,
      posts: mockPosts,
    });
    if (matchedPosts && matchedPosts.length > 0) {
      // Create a reading with the top 3 matched posts.
      readingPosts = matchedPosts.slice(0, 3);
    }
  } catch (aiError) {
    console.error('AI matching failed, using default sorted posts.', aiError);
  }
  
  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#FDFBF7] text-[#44403C] font-sans">
      <AuraBackground vibe={vibeVector} />
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-primary">Loading the cosmos...</div>}>
        <DashboardClient initialPosts={readingPosts} vibeVector={vibeVector} feedPosts={FEED_DATA} archetype={decodeURIComponent(archetype)} />
      </Suspense>
    </main>
  );
}
