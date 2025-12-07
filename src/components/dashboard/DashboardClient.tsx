'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { BookMarked, RefreshCw, Sparkles, LogOut, Orbit } from 'lucide-react';
import { useRouter } from 'next/navigation';

import type { Post, VibeVector } from '@/types';
import TarotCard from '@/components/dashboard/TarotCard';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogTrigger,
} from '@/components/ui/dialog';
import Grimoire from '@/components/dashboard/Grimoire';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import SocialFeed from '@/components/community/SocialFeed';
import AuraProfile from '@/components/dashboard/AuraProfile';
import { useToast } from '@/hooks/use-toast';
import { useSession } from '@/lib/session-context';
import { classifyBlueskyPost } from '@/ai/flows/classify-bluesky-posts';
import { matchUserProfilesWithPosts } from '@/ai/flows/match-user-profiles-with-posts';
import type { FeedViewPost } from '@atproto/api/dist/client/types/app/bsky/feed/defs';
import type { PostView } from '@atproto/api/dist/client/types/app/bsky/feed/post';


const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.3,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 100,
      damping: 12,
    },
  },
};

const PLANET_KEYWORDS: { [key in keyof VibeVector]: string[] } = {
  mars: ['challenge', 'fitness', 'startup', 'hustle', 'protest', 'energy', 'debate'],
  venus: ['art', 'music', 'beautiful', 'love', 'relationship', 'design', 'poetry'],
  mercury: ['meme', 'funny', 'shitpost', 'weird', 'tech', 'science', 'news'],
  moon: ['mental health', 'feeling', 'family', 'food', 'cozy', 'memory', 'dream'],
  saturn: ['work', 'job', 'career', 'productivity', 'discipline', 'finance', 'real estate'],
};

async function processSequentially<T, R>(
  items: T[],
  processFn: (item: T) => Promise<R | null>
): Promise<R[]> {
  const results: R[] = [];
  for (const item of items) {
    const result = await processFn(item);
    if (result) {
      results.push(result);
    }
    // Add a small delay to avoid hitting rate limits
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  return results;
}


export default function DashboardClient({ vibeVector, feedPosts, archetype }: { vibeVector: VibeVector; feedPosts: any[], archetype: string }) {
  const [readingPosts, setReadingPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const router = useRouter();
  const { toast } = useToast();
  const { session, atp, logout } = useSession();

  const generateReading = useCallback(async () => {
    if (!atp?.session) return;
    setIsLoading(true);

    try {
        // 1. Determine top planets from vibe vector
        const sortedVibes = (Object.entries(vibeVector) as [keyof VibeVector, number][])
            .sort((a, b) => b[1] - a[1]);
        
        const topPlanet = sortedVibes[0][0];
        const secondPlanet = sortedVibes[1][0];

        // 2. Create search query from keywords
        const searchTerms = [...PLANET_KEYWORDS[topPlanet], ...PLANET_KEYWORDS[secondPlanet]];
        const query = searchTerms[Math.floor(Math.random() * searchTerms.length)];

        // 3. Search for posts instead of fetching timeline
        const response = await atp.app.bsky.feed.searchPosts({ q: query, limit: 40 });
        const searchedPosts = response.data.posts.filter(p => (p.record as any).text);

        // 4. Define the classification function for a single post
        const classifyPost = async (p: PostView): Promise<Post | null> => {
            try {
                const result = await classifyBlueskyPost({ text: (p.record as any).text });
                return {
                    uri: p.uri,
                    text: (p.record as any).text,
                    created_at: (p.record as any).createdAt,
                    ...result
                };
            } catch (e) {
                console.error("Error classifying post:", e);
                return null;
            }
        };
        
        // 5. Classify posts sequentially
        const classifiedPosts = await processSequentially(searchedPosts, classifyPost);

        // 6. Match posts with vibe vector
        const matchedPosts = await matchUserProfilesWithPosts({
            userVibeVector: vibeVector,
            posts: classifiedPosts,
        });

        // 7. Set the reading with the top 3 matches
        setReadingPosts(matchedPosts.slice(0, 3));

    } catch (error) {
      console.error("Failed to generate reading:", error);
      toast({
        variant: "destructive",
        title: "Could not fetch the cosmos",
        description: "There was an error fetching your reading. Please try again.",
      });
    } finally {
        setIsLoading(false);
    }
  }, [atp, vibeVector, toast]);

  useEffect(() => {
    if (session) {
      generateReading();
    } else {
        // If there's no session, we shouldn't be on this page.
        // Redirect to login after a short delay to allow session check.
        const timer = setTimeout(() => {
            if (!session) {
                router.replace('/login');
            }
        }, 1000);
        return () => clearTimeout(timer);
    }
  }, [session, generateReading, router]);
  
  useEffect(() => {
    const storedPosts = localStorage.getItem('aurascopes-grimoire');
    if (storedPosts) {
        setSavedPosts(JSON.parse(storedPosts));
    }
  }, []);

  const handleSavePost = (postToSave: Post) => {
    const isAlreadySaved = savedPosts.some(p => p.uri === postToSave.uri);
    if (isAlreadySaved) {
        toast({
            title: "Already in Grimoire",
            description: "You have already saved this reading.",
        });
        return;
    }
    const newSavedPosts = [...savedPosts, postToSave];
    setSavedPosts(newSavedPosts);
    localStorage.setItem('aurascopes-grimoire', JSON.stringify(newSavedPosts));
    toast({
        title: "Reading Saved",
        description: "The message has been added to your Grimoire.",
    });
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  }

  if (isLoading) {
      return (
          <div className="flex h-screen w-full flex-col items-center justify-center gap-4 text-center">
              <Sparkles className="w-12 h-12 text-primary animate-spin-slow" />
              <h2 className="text-2xl font-serif italic text-primary">Generating your Reading...</h2>
              <p className="text-stone-500">The ether is buzzing. Please wait a moment.</p>
          </div>
      )
  }

  if (!isLoading && readingPosts.length === 0) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4 text-center">
        <h2 className="text-3xl font-headline text-glow">The Ether is Quiet</h2>
        <p className="text-muted-foreground">We couldn't find any resonant posts for your vibe right now. <br /> Try again in a bit.</p>
        <Button onClick={() => generateReading()} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
          <RefreshCw className="mr-2 h-4 w-4" />
          Try Again
        </Button>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col p-4 sm:p-6 md:p-8">
      <header className="relative z-10 w-full max-w-7xl mx-auto py-8 flex justify-between items-start">
        <div>
            <h1 className="font-serif text-5xl italic">Your Reading</h1>
            <p className="text-stone-500 mt-2">A transmission from the cosmos, curated for your unique resonance.</p>
        </div>
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button onClick={handleLogout} variant="ghost" size="icon" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
                        <LogOut />
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Logout</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
      </header>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 w-full max-w-7xl mx-auto gap-16">
        {/* Left Column: The Reading */}
        <motion.div 
          className="flex flex-col gap-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {readingPosts.map((post) => (
            <motion.div key={post.uri} variants={itemVariants}>
              <TarotCard post={post} vibeVector={vibeVector} isStatic={true} onSavePost={handleSavePost} />
            </motion.div>
          ))}
        </motion.div>

        {/* Right Column: The Atmosphere */}
        <div className="hidden lg:block relative">
          <div className="sticky top-8 space-y-8">
             <AuraProfile archetype={archetype} vibeVector={vibeVector} />
             <div>
                <h2 className="font-serif text-3xl italic text-stone-600 mb-4">The Atmosphere</h2>
                <SocialFeed posts={feedPosts} />
             </div>
          </div>
        </div>
      </div>
      
      <footer className="relative z-10 flex items-center justify-center gap-4 py-12">
        <Dialog>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="icon" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
                      <BookMarked />
                    </Button>
                  </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Open Grimoire</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          <Grimoire savedPosts={savedPosts} />
        </Dialog>

         <Button onClick={() => generateReading()} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
          <RefreshCw className="mr-2 h-4 w-4" />
          New Reading
        </Button>
         <Button onClick={() => router.push('/calibration')} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
          <Orbit className="mr-2 h-4 w-4" />
          Recalibrate
        </Button>
      </footer>
    </div>
  );
}
