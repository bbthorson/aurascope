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
import { AppBskyFeedDefs, AppBskyFeedPost } from '@atproto/api';
import { FeedManager } from '@/lib/feed-manager';
import { PLANET_KEYWORDS } from '@/lib/constants';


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



export default function DashboardClient({ vibeVector, archetype }: { vibeVector: VibeVector; archetype: string }) {
  const [readingPosts, setReadingPosts] = useState<Post[]>([]);
  const [atmospherePosts, setAtmospherePosts] = useState<AppBskyFeedDefs.PostView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);

  // Local state for the vibe vector so it can evolve
  const [localVibeVector, setLocalVibeVector] = useState<VibeVector>(vibeVector);

  const router = useRouter();
  const { toast } = useToast();
  const { session, atp } = useSession();

  const generateReading = useCallback(async () => {
    if (!atp?.session || !atp) return;
    setIsLoading(true);

    try {
      const feedManager = new FeedManager(atp);

      // 1. Ingest (Aggregate)
      // Fetch posts from timeline and cohort feeds
      const aggregatedPosts = await feedManager.aggregateFeeds({ limit: 50 });

      // Convert to simplified view for Atmosphere if needed, or just use as is
      // We filter out posts without text
      const validPosts = aggregatedPosts.filter(p =>
        (p.post.record as AppBskyFeedPost.Record)?.text
      );

      setAtmospherePosts(validPosts.map(p => p.post));

      // 2. Curate (Score/Filter)
      // Use localVibeVector here so subsequent readings reflect the "shift"
      const curatedPosts = await feedManager.curateFeed(validPosts, localVibeVector);

      // 3. Set the reading
      setReadingPosts(curatedPosts.slice(0, 3));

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
  }, [atp, localVibeVector, toast]);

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

    // Check for stored session vibe vector updates
    const storedVibe = sessionStorage.getItem('vibeVector');
    if (storedVibe) {
      try {
        const parsed = JSON.parse(storedVibe);
        // Ensure it has the keys we expect
        if (typeof parsed.mars === 'number') {
          setLocalVibeVector(parsed);
        }
      } catch (e) {
        console.error("Failed to parse stored vibe vector", e);
      }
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

  const handleInteraction = (post: AppBskyFeedDefs.PostView, type: 'like' | 'repost' | 'reply') => {
    // 1. Determine Planet
    const text = (post.record as AppBskyFeedPost.Record).text || '';
    let detectedPlanet: keyof VibeVector | null = null;

    const lowerText = text.toLowerCase();
    for (const [planet, keywords] of Object.entries(PLANET_KEYWORDS)) {
      if (keywords.some(k => lowerText.includes(k))) {
        detectedPlanet = planet as keyof VibeVector;
        break;
      }
    }

    // If we can't detect a planet, we might distribute the boost or just skip
    // For now, let's boost "Moon" (Emotion/Intuition) as a fallback for general engagement
    if (!detectedPlanet) detectedPlanet = 'moon';

    // 2. Calculate Boost
    let boostAmount = 0.0;
    switch (type) {
      case 'like': boostAmount = 0.05; break;
      case 'reply': boostAmount = 0.08; break;
      case 'repost': boostAmount = 0.10; break;
    }

    // 3. Update Vector
    setLocalVibeVector(prev => {
      const next = { ...prev };
      if (detectedPlanet) {
        next[detectedPlanet] += boostAmount;
      }

      // Normalize
      const total = Object.values(next).reduce((sum, v) => sum + v, 0);
      if (total > 0) {
        for (const key in next) {
          next[key as keyof VibeVector] /= total;
          next[key as keyof VibeVector] = parseFloat(next[key as keyof VibeVector].toFixed(3));
        }
      }

      // Persist
      sessionStorage.setItem('vibeVector', JSON.stringify(next));

      return next;
    });

    // 4. Feedback
    toast({
      title: "Your Aura Shifts...",
      description: `Engagement with ${detectedPlanet} energy has altered your resonance.`,
    });
  };

  if (isLoading) {
    return (
      <div className="relative flex min-h-[90vh] w-full flex-col items-center justify-center p-8">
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
      <div className="relative flex min-h-[90vh] w-full flex-col items-center justify-center p-8">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <h2 className="text-3xl font-headline text-glow">The Ether is Quiet</h2>
          <p className="text-muted-foreground">We couldn&apos;t find any resonant posts for your vibe right now. <br /> Try again in a bit.</p>
          <div className="flex gap-4">
            <Button onClick={() => generateReading()} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
            <Button onClick={() => generateReading()} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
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
    <div className="relative flex w-full flex-col">
      <header className="relative z-10 w-full max-w-7xl mx-auto py-8 flex justify-between items-start">
        <div>
          <h1 className="font-serif text-5xl italic">Your Reading</h1>
          <p className="text-stone-500 mt-2">A transmission from the cosmos, curated for your unique resonance.</p>
        </div>
      </header>

      {/* Main Grid: Vertical on Mobile, Side-by-Side on Desktop */}
      <div className="relative z-10 flex flex-col lg:grid lg:grid-cols-2 w-full max-w-7xl mx-auto gap-16">

        {/* Section 1: The Altar (Top on Mobile, Left on Desktop) */}
        {/* Mobile: min-h-[90vh] to dominate view. Desktop: standard block */}
        <div className="flex flex-col min-h-[90vh] lg:min-h-0 lg:block">
           <motion.div
            className="flex flex-col gap-8 justify-center h-full"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {readingPosts.map((post) => (
              <motion.div key={post.uri} variants={itemVariants}>
                <TarotCard post={post} onSavePost={handleSavePost} />
              </motion.div>
            ))}

            {/* Action Buttons inside Altar for mobile context */}
            <div className="flex items-center justify-center gap-4 py-8 lg:hidden">
                 <Button onClick={() => generateReading()} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  New Reading
                </Button>
                 <Button onClick={() => router.push('/calibration')} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
                  <Orbit className="mr-2 h-4 w-4" />
                  Recalibrate
                </Button>
            </div>
          </motion.div>
        </div>

        {/* Section 2: The Atmosphere (Bottom on Mobile, Right on Desktop) */}
        <div className="relative">
          <div className="lg:sticky lg:top-8 space-y-8">
            <AuraProfile archetype={archetype} vibeVector={localVibeVector} />
            <div>
              <h2 className="font-serif text-3xl italic text-stone-600 mb-4">The Atmosphere</h2>
              <SocialFeed posts={atmospherePosts.map((post) => ({ post }))} onInteraction={handleInteraction} />
            </div>
          </div>
        </div>
      </div>

      <footer className="hidden lg:flex relative z-10 items-center justify-center gap-4 py-12">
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
