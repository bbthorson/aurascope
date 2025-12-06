import { Suspense } from 'react';
import type { VibeVector } from '@/types';
import { mockPosts } from '@/lib/mock-data';
import { matchUserProfilesWithPosts } from '@/ai/flows/match-user-profiles-with-posts';
import DashboardClient from '@/components/dashboard/DashboardClient';
import AuraBackground from '@/components/dashboard/AuraBackground';

export default async function DashboardPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const vectorString = searchParams.vector as string;
  let vibeVector: VibeVector;
  let sortedPosts = mockPosts.sort((a, b) => b.vibe_score - a.vibe_score).slice(0, 9); // Default fallback

  try {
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
      sortedPosts = matchedPosts.slice(0, 9);
    }
  } catch (aiError) {
    console.error('AI matching failed, using default sorted posts.', aiError);
  }
  
  return (
    <main className="relative h-screen w-full overflow-hidden">
      <AuraBackground vibe={vibeVector} />
      <Suspense fallback={<div className="flex h-full items-center justify-center text-primary">Loading the cosmos...</div>}>
        <DashboardClient initialPosts={sortedPosts} vibeVector={vibeVector} />
      </Suspense>
    </main>
  );
}
