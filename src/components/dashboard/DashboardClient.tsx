'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookMarked, RefreshCw, Sparkles, Orbit } from 'lucide-react';
import { useRouter } from 'next/navigation';

import type { Post, VibeVector } from '@/types';
// Removed unused TarotCard import
// import TarotCard from '@/components/dashboard/TarotCard';
import CardDeck from '@/components/dashboard/CardDeck';
import RitualCard from '@/components/dashboard/RitualCard';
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

// const itemVariants = {
//   hidden: { opacity: 0, y: 20 },
//   visible: {
//     opacity: 1,
//     y: 0,
//     transition: {
//       type: 'spring',
//       stiffness: 100,
//       damping: 12,
//     },
//   },
// };



export default function DashboardClient({ vibeVector, archetype }: { vibeVector: VibeVector; archetype: string }) {
  const [readingPosts, setReadingPosts] = useState<Post[]>([]);
  const [atmospherePosts, setAtmospherePosts] = useState<AppBskyFeedDefs.PostView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);

  // Local state for the vibe vector so it can evolve
  const [localVibeVector, setLocalVibeVector] = useState<VibeVector>(vibeVector);
  const [accumulatedVibeShift, setAccumulatedVibeShift] = useState<Partial<VibeVector>>({});

  // Ritual State
  const [activeCardIndex, setActiveCardIndex] = useState<number | null>(null);
  const [processedCardIds, setProcessedCardIds] = useState<string[]>([]);

  const router = useRouter();
  const { toast } = useToast();
  const { session, atp } = useSession();

  const generateReading = useCallback(async () => {
    if (!atp?.session || !atp) return;
    setIsLoading(true);
    setProcessedCardIds([]); // Reset processed cards on new reading

    try {
      const feedManager = new FeedManager(atp);

      // 1. Ingest (Aggregate)
      const aggregatedPosts = await feedManager.aggregateFeeds({ limit: 50 });

      // Convert to simplified view for Atmosphere if needed, or just use as is
      const validPosts = aggregatedPosts.filter(p =>
        (p.post.record as AppBskyFeedPost.Record)?.text
      );

      setAtmospherePosts(validPosts.map(p => p.post));

      // 2. Curate (Score/Filter)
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

    const storedVibe = sessionStorage.getItem('vibeVector');
    if (storedVibe) {
      try {
        const parsed = JSON.parse(storedVibe);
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
    if (!isAlreadySaved) {
        const newSavedPosts = [...savedPosts, postToSave];
        setSavedPosts(newSavedPosts);
        localStorage.setItem('aurascopes-grimoire', JSON.stringify(newSavedPosts));
        toast({
            title: "Reading Saved",
            description: "The message has been added to your Grimoire.",
        });
    } else {
        toast({
            title: "Already in Grimoire",
            description: "You have already saved this reading.",
        });
    }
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

    if (!detectedPlanet) detectedPlanet = 'moon';

    // 2. Calculate Boost
    let boostAmount = 0.0;
    switch (type) {
      case 'like': boostAmount = 0.05; break;
      case 'reply': boostAmount = 0.08; break;
      case 'repost': boostAmount = 0.10; break;
    }

    // 3. Update Vector (Damped)
    if (detectedPlanet) {
      // Update accumulation first
      const newAccumulation = { ...accumulatedVibeShift };
      newAccumulation[detectedPlanet] = (newAccumulation[detectedPlanet] || 0) + boostAmount;
      setAccumulatedVibeShift(newAccumulation);

      // Check threshold (e.g., > 0.1 total shift)
      const currentShift = newAccumulation[detectedPlanet] || 0;
      if (currentShift > 0.1) {
          // Apply change to actual vector
          setLocalVibeVector(prev => {
            const next = { ...prev };
            next[detectedPlanet!] += currentShift;

            // Normalize
            const total = Object.values(next).reduce((sum, v) => sum + v, 0);
            if (total > 0) {
              for (const key in next) {
                next[key as keyof VibeVector] /= total;
                next[key as keyof VibeVector] = parseFloat(next[key as keyof VibeVector].toFixed(3));
              }
            }
            sessionStorage.setItem('vibeVector', JSON.stringify(next));
            return next;
          });

          // Reset accumulation for this planet
          newAccumulation[detectedPlanet] = 0;
          setAccumulatedVibeShift(newAccumulation);

           toast({
            title: "Your Aura Shifts...",
            description: `Engagement with ${detectedPlanet} energy has altered your resonance.`,
          });
      }
    }
  };

  // Ritual Handlers
  const filteredCards = readingPosts.filter(p => !processedCardIds.includes(p.uri));

  const handleCardClick = (index: number) => {
      // The deck displays `filteredCards`. Index 0 is the top card.
      setActiveCardIndex(index);
  };

  const handleKeep = () => {
    if (activeCardIndex !== null && filteredCards[activeCardIndex]) {
        const card = filteredCards[activeCardIndex];
        handleSavePost(card);
        setProcessedCardIds(prev => [...prev, card.uri]);
        setActiveCardIndex(null);
    }
  };

  const handleRelease = () => {
    if (activeCardIndex !== null && filteredCards[activeCardIndex]) {
        const card = filteredCards[activeCardIndex];
        setProcessedCardIds(prev => [...prev, card.uri]);
        setActiveCardIndex(null);
    }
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

  // If readingPosts is empty initially
  if (!isLoading && readingPosts.length === 0) {
     // ... (Existing empty state logic)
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

  const isRitualComplete = processedCardIds.length >= readingPosts.length && readingPosts.length > 0;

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
        <div className="flex flex-col min-h-[50vh] lg:min-h-[70vh] justify-center">
           <AnimatePresence mode="wait">
            {!isRitualComplete ? (
               <motion.div
                key="deck"
                className="flex flex-col gap-8 justify-center h-full"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <CardDeck cards={filteredCards} onCardClick={handleCardClick} />

                {/* Mobile Actions */}
                <div className="flex items-center justify-center gap-4 py-8 lg:hidden">
                    {/* ... actions ... */}
                     <Button onClick={() => generateReading()} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
                      <RefreshCw className="mr-2 h-4 w-4" />
                      New Reading
                    </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="complete"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center text-center gap-6"
              >
                  <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-stone-800 to-stone-900 flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.1)]">
                      <Sparkles className="w-10 h-10 text-stone-200" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-serif italic text-stone-200">Ritual Complete</h2>
                    <p className="text-stone-500 mt-2">The energies have been acknowledged.</p>
                  </div>
                   <Button onClick={() => generateReading()} variant="outline" className="rounded-full mt-4">
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Draw Again
                   </Button>
              </motion.div>
            )}
           </AnimatePresence>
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

      {/* Ritual Modal */}
      <AnimatePresence>
        {activeCardIndex !== null && filteredCards[activeCardIndex] && (
            <RitualCard
                post={filteredCards[activeCardIndex]}
                onKeep={handleKeep}
                onRelease={handleRelease}
            />
        )}
      </AnimatePresence>
    </div>
  );
}
