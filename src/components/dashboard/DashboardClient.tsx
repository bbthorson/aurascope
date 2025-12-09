'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { BookMarked, RefreshCw, Sparkles, Orbit } from 'lucide-react';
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
import { AppBskyFeedDefs, AppBskyFeedPost } from '@atproto/api';
import Sidebar from '../ui/sidebar';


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

export default function DashboardClient({ vibeVector, archetype }: { vibeVector: VibeVector; archetype: string }) {
  const [readingPosts, setReadingPosts] = useState<Post[]>([]);
  const [atmospherePosts, setAtmospherePosts] = useState<AppBskyFeedDefs.PostView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const router = useRouter();
  const { toast } = useToast();
  const { session, atp } = useSession();

  const generateReading = useCallback(async (broadenSearch = false) => {
    if (!atp?.session) return;
    setIsLoading(true);

    try {
        let searchTerms: string[] = [];
        if (broadenSearch) {
            searchTerms = Object.values(PLANET_KEYWORDS).flat();
        } else {
            const sortedVibes = (Object.entries(vibeVector) as [keyof VibeVector, number][])
                .sort((a, b) => b[1] - a[1]);
            
            const topPlanet = sortedVibes[0][0];
            const secondPlanet = sortedVibes[1][0];
            searchTerms = [...PLANET_KEYWORDS[topPlanet], ...PLANET_KEYWORDS[secondPlanet]];
        }
        
        const query = searchTerms[Math.floor(Math.random() * searchTerms.length)];

        // 3. Search for posts instead of fetching timeline
        const response = await atp.app.bsky.feed.searchPosts({ q: query, limit: 40 });
        const searchedPosts = response.data.posts.filter(p => (p.record as AppBskyFeedPost.Record).text);
        setAtmospherePosts(searchedPosts);

        // 4. Define the classification function for a single post
        const classifyPost = async (p: AppBskyFeedDefs.PostView): Promise<Post | null> => {
            try {
                const result = await classifyBlueskyPost({ text: (p.record as AppBskyFeedPost.Record).text });
                return {
                    uri: p.uri,
                    text: (p.record as AppBskyFeedPost.Record).text,
                    created_at: (p.record as AppBskyFeedPost.Record).createdAt,
                    planet_label: result.planetLabel as Post['planet_label'],
                    vibe_score: result.vibeScore,
                    author: {
                        handle: p.author.handle,
                        displayName: p.author.displayName,
                        avatar: p.author.avatar,
                    }
                };
            } catch (e) {
                console.error("Error classifying post:", e);
                return null;
            }
        };
        
        // 5. Classify posts in parallel
        const classificationPromises = searchedPosts.map(classifyPost);
        const classifiedPosts = (await Promise.all(classificationPromises)).filter((p): p is Post => p !== null);

        // 6. Match posts with vibe vector
        const matchedPosts = await matchUserProfilesWithPosts({
            userVibeVector: vibeVector,
            posts: classifiedPosts,
        });

        // 7. Set the reading with the top 3 matches
        setReadingPosts(matchedPosts.slice(0, 3) as Post[]);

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
    }
  }, [session, generateReading]);
  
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

  if (isLoading) {
      return (
          <div className="relative flex min-h-screen w-full flex-col p-4 sm:p-6 md:p-8 pl-0 md:pl-28">
            <div className="hidden md:block">
              <Sidebar />
            </div>
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                <Sparkles className="w-12 h-12 text-primary animate-spin-slow" />
                <h2 className="text-2xl font-serif italic text-primary">Generating your Reading...</h2>
                <p className="text-stone-500">The ether is buzzing. Please wait a moment.</p>
            </div>
          </div>
      )
  }

  if (!isLoading && readingPosts.length === 0) {
    return (
      <div className="relative flex min-h-screen w-full flex-col p-4 sm:p-6 md:p-8 pl-0 md:pl-28">
        <div className="hidden md:block">
            <Sidebar />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <h2 className="text-3xl font-headline text-glow">The Ether is Quiet</h2>
            <p className="text-muted-foreground">We couldn&apos;t find any resonant posts for your vibe right now. <br /> Try again in a bit.</p>
            <div className="flex gap-4">
                <Button onClick={() => generateReading()} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
                <RefreshCw className="mr-2 h-4 w-4" />
                Try Again
                </Button>
                <Button onClick={() => generateReading(true)} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
                    <Sparkles className="mr-2 h-4 w-4" />
                    Broaden Search
                </Button>
                <Button onClick={() => router.push('/calibration')} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
                    <Orbit className="mr-2 h-4 w-4" />
                    Recalibrate
                </Button>
            </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col p-4 sm:p-6 md:p-8 pl-0 md:pl-28">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <header className="relative z-10 w-full max-w-7xl mx-auto py-8 flex justify-between items-start">
        <div>
            <h1 className="font-serif text-5xl italic">Your Reading</h1>
            <p className="text-stone-500 mt-2">A transmission from the cosmos, curated for your unique resonance.</p>
        </div>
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
              <TarotCard post={post} isStatic={true} onSavePost={handleSavePost} />
            </motion.div>
          ))}
        </motion.div>

        {/* Right Column: The Atmosphere */}
        <div className="hidden lg:block relative">
          <div className="sticky top-8 space-y-8">
             <AuraProfile archetype={archetype} vibeVector={vibeVector} />
             <div>
                <h2 className="font-serif text-3xl italic text-stone-600 mb-4">The Atmosphere</h2>
                <SocialFeed posts={atmospherePosts.map((post) => ({ post }))} />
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
