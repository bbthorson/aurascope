'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookMarked, RefreshCw, Sparkles, Orbit } from 'lucide-react';
import { useRouter } from 'next/navigation';

import type { Post, VibeVector } from '@/types';
// Removed unused TarotCard import
// import TarotCard from '@/components/dashboard/TarotCard';
import CardDeck from '@/components/dashboard/CardDeck';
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
import { PLANET_PATTERNS } from '@/lib/constants';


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

export default function DashboardClient({ vibeVector, archetype }: { vibeVector: VibeVector; archetype: string }) {
  const [readingPosts, setReadingPosts] = useState<Post[]>([]);
  // Use FeedViewPost[] instead of PostView[] to preserve full post data
  const [feedViewPosts, setFeedViewPosts] = useState<AppBskyFeedDefs.FeedViewPost[]>([]);

  const [isFetching, setIsFetching] = useState(false);
  const [isCurating, setIsCurating] = useState(false);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);

  // Local state for the vibe vector so it can evolve
  const [localVibeVector, setLocalVibeVector] = useState<VibeVector>(vibeVector);

  // Optimization: Use useRef for accumulation to avoid re-renders on every interaction
  const accumulatedVibeShift = useRef<Partial<VibeVector>>({});

  // Optimization: Cache LLM classification results to avoid redundant API calls
  const classificationCache = useRef<Map<string, Post>>(new Map());

  // Ritual State
  const [processedCardIds, setProcessedCardIds] = useState<string[]>([]);
  const [revealedCardsCount, setRevealedCardsCount] = useState(0);

  const router = useRouter();
  const { toast } = useToast();
  const { session, atp } = useSession();

  const [loadingMessage, setLoadingMessage] = useState("Consulting the Ether...");

  // Optimization: Prevent unmounting dashboard when appending posts (isLoading only for empty states)
  const isLoading = (isFetching && feedViewPosts.length === 0) || (isCurating && readingPosts.length === 0);

  // Loading Message Effect
  useEffect(() => {
    if (isLoading) {
      const messages = [
        "Consulting the Ether...",
        "Aligning with the Stars...",
        "Gathering Resonance...",
        "Decoding Transmissions..."
      ];
      let i = 0;
      const interval = setInterval(() => {
        i = (i + 1) % messages.length;
        setLoadingMessage(messages[i]);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isLoading]);

  // 1. Fetch Feed (Ingest) - Only runs on mount or explicit refresh
  const fetchFeed = useCallback(async () => {
    if (!atp?.session || !atp) return;
    setIsFetching(true);
    // Clear state to ensure full loading screen (ritual) triggers on refresh
    setFeedViewPosts([]);
    setReadingPosts([]);
    try {
        const feedManager = new FeedManager(atp);
        const aggregatedPosts = await feedManager.aggregateFeeds({ limit: 50 });

        // Filter out posts without text
        const validPosts = aggregatedPosts.filter(p =>
            (p.post.record as AppBskyFeedPost.Record)?.text
        );

        setFeedViewPosts(validPosts);
    } catch (error) {
        console.error("Failed to fetch feed:", error);
        toast({
            variant: "destructive",
            title: "Connection Lost",
            description: "Could not fetch new signals from the ether.",
        });
    } finally {
        setIsFetching(false);
    }
  }, [atp, toast]);

  const fetchMoreAtmosphere = useCallback(async () => {
    if (!atp?.session || !atp || isFetching) return;
    setIsFetching(true);
    try {
        const feedManager = new FeedManager(atp);
        // We use cursors internally in FeedManager now
        const morePosts = await feedManager.aggregateFeeds({ limit: 20 });
        
        // Filter empty text first (cheap)
        const candidates = morePosts.filter(p => (p.post.record as AppBskyFeedPost.Record)?.text);

        setFeedViewPosts(prev => {
            // Optimization: Use Set for O(N) deduplication without intermediate array allocation
            const existingUris = new Set<string>();
            for (const p of prev) {
                existingUris.add(p.post.uri);
            }

            const uniqueNewPosts = candidates.filter(p => !existingUris.has(p.post.uri));

            if (uniqueNewPosts.length === 0) return prev; // Avoid re-render if no new posts

            return [...prev, ...uniqueNewPosts];
        });
    } catch (error) {
        console.error("Failed to fetch more atmosphere:", error);
    } finally {
        setIsFetching(false);
    }
  }, [atp, isFetching]);

  // 2. Curate Feed - Runs when posts change OR vibe vector changes
  const curateReading = useCallback(async () => {
      if (feedViewPosts.length === 0 || !atp) return;

      setIsCurating(true);
      setProcessedCardIds([]); // Reset processed cards on new reading
      setRevealedCardsCount(0); // Reset reveal sequence

      try {
          const feedManager = new FeedManager(atp);
          
          // Intentional delay: Scanning the ether
          await new Promise(resolve => setTimeout(resolve, 1200));
          
          // Pass the classification cache to avoid re-running LLM on same posts
          const curatedPosts = await feedManager.curateFeed(feedViewPosts, localVibeVector, classificationCache.current);
          
          // Intentional delay: Aligning resonance
          await new Promise(resolve => setTimeout(resolve, 800));
          
          setReadingPosts(curatedPosts.slice(0, 3));
      } catch (error) {
           console.error("Failed to curate reading:", error);
           // Don't show toast here as it might be frequent (on interaction)
      } finally {
          setIsCurating(false);
      }
  }, [atp, feedViewPosts, localVibeVector]);

  // Initial Fetch Effect
  useEffect(() => {
    if (session) {
        fetchFeed();
    }
  }, [session, fetchFeed]);

  // Curation Effect
  useEffect(() => {
      if (feedViewPosts.length > 0) {
          curateReading();
      }
  }, [feedViewPosts, localVibeVector, curateReading]);

  // Reveal Sequence Effect
  useEffect(() => {
    if (readingPosts.length > 0 && revealedCardsCount === 0) {
      const timeout = setTimeout(() => {
        const interval = setInterval(() => {
          setRevealedCardsCount(prev => {
            if (prev < readingPosts.length) return prev + 1;
            clearInterval(interval);
            return prev;
          });
        }, 600);
        return () => clearInterval(interval);
      }, 500); // Initial delay
      return () => clearTimeout(timeout);
    }
  }, [readingPosts, revealedCardsCount]);

  // Sync vibe vector to storage
  useEffect(() => {
    if (localVibeVector) {
      sessionStorage.setItem('vibeVector', JSON.stringify(localVibeVector));
    }
  }, [localVibeVector]);

  // Load Saved Posts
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

  const handleSavePost = useCallback((postToSave: Post) => {
    // Check duplicates before updating state to avoid side effects in setter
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
  }, [savedPosts, toast]);

  const handleInteraction = useCallback((post: AppBskyFeedDefs.PostView, type: 'like' | 'repost' | 'reply') => {
    // 1. Determine Planet
    const text = (post.record as AppBskyFeedPost.Record).text || '';
    let detectedPlanet: keyof VibeVector | null = null;

    // Optimization: Use pre-compiled Regex for O(N) detection instead of O(N*M) loop
    for (const { planet, regex } of PLANET_PATTERNS) {
      if (regex.test(text)) {
        detectedPlanet = planet;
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
      // Update accumulation ref
      accumulatedVibeShift.current[detectedPlanet] = (accumulatedVibeShift.current[detectedPlanet] || 0) + boostAmount;

      // Check threshold (e.g., > 0.1 total shift)
      const currentShift = accumulatedVibeShift.current[detectedPlanet] || 0;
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
            return next;
          });

          // Reset accumulation for this planet
          accumulatedVibeShift.current[detectedPlanet] = 0;

           toast({
            title: "Your Aura Shifts...",
            description: `Engagement with ${detectedPlanet} energy has altered your resonance.`,
          });
      }
    }
  }, [toast]);

  // Ritual Handlers
  const filteredCards = useMemo(() => {
    const unseen = readingPosts.filter(p => !processedCardIds.includes(p.uri));
    // During reveal, we show only as many cards as have been "drawn"
    return unseen.slice(0, revealedCardsCount);
  }, [readingPosts, processedCardIds, revealedCardsCount]);

  // Optimization: Stable handlers that don't depend on filteredCards list state
  const handleKeep = useCallback((card: Post) => {
      handleSavePost(card);
      setProcessedCardIds(prev => [...prev, card.uri]);
  }, [handleSavePost]);

  const handleRelease = useCallback((card: Post) => {
      setProcessedCardIds(prev => [...prev, card.uri]);
  }, []);

  if (isLoading) {
    return (
      <div className="relative flex min-h-[90vh] w-full flex-col items-center justify-center p-8">
        <div
          className="flex flex-1 flex-col items-center justify-center gap-4 text-center"
          role="status"
          aria-live="polite"
        >
          <Sparkles className="w-12 h-12 text-primary animate-spin-slow" aria-hidden="true" />
          <h2 className="text-2xl font-serif italic text-primary min-h-[2rem]">
            <AnimatePresence mode="wait">
               <motion.span
                  key={loadingMessage}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
               >
                 {loadingMessage}
               </motion.span>
            </AnimatePresence>
          </h2>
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
            <Button onClick={() => fetchFeed()} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
            <Button onClick={() => fetchFeed()} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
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
  const isRitualInProgress = readingPosts.length > 0 && !isRitualComplete;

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
        <motion.div
            className="flex flex-col justify-center transition-all duration-500 overflow-hidden"
            animate={{
                minHeight: isRitualComplete ? "20vh" : "50vh",
                opacity: 1
            }}
            initial={{ minHeight: "50vh" }}
        >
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
                <CardDeck
                    cards={filteredCards}
                    onKeep={handleKeep}
                    onRelease={handleRelease}
                />

                {/* Mobile Actions */}
                <div className="flex items-center justify-center gap-4 py-8 lg:hidden">
                     <Button onClick={() => fetchFeed()} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
                      <RefreshCw className="mr-2 h-4 w-4" />
                      New Reading
                    </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="complete"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center text-center gap-8 py-12"
              >
                  <div className="relative">
                      <motion.div 
                        className="absolute -inset-4 bg-primary/20 blur-3xl rounded-full"
                        animate={{ opacity: [0.2, 0.4, 0.2] }}
                        transition={{ duration: 4, repeat: Infinity }}
                      />
                      <Sparkles className="w-16 h-16 text-primary relative z-10" />
                  </div>
                  
                  <div className="space-y-4 max-w-md relative z-10">
                    <h2 className="text-3xl font-serif italic text-stone-200">The Stars have Spoken</h2>
                    <p className="text-stone-400 leading-relaxed">
                        Your ritual is complete. Take a moment to sit with these transmissions. 
                        What resonance do you carry with you into the physical realm?
                    </p>
                  </div>

                  <div className="flex flex-col gap-4 items-center">
                      <Button onClick={() => router.push('/grimoire')} variant="outline" className="rounded-full bg-white/5 backdrop-blur-sm border-stone-800/50 text-stone-300 hover:bg-white/10">
                        <BookMarked className="mr-2 h-4 w-4" />
                        View your Grimoire
                      </Button>
                      <Button onClick={() => fetchFeed()} variant="ghost" size="sm" className="text-stone-500 hover:text-stone-300">
                          <RefreshCw className="mr-2 h-3 w-3" />
                          Begin a New Alignment
                      </Button>
                  </div>
              </motion.div>
            )}
           </AnimatePresence>
        </motion.div>

        {/* Section 2: The Atmosphere (Bottom on Mobile, Right on Desktop) */}
        <div className={`relative transition-all duration-1000 ${isRitualInProgress ? 'opacity-10 blur-[2px] pointer-events-none' : 'opacity-100'}`}>
          {isRitualInProgress && (
            <div className="absolute inset-0 flex items-start justify-center z-20 pt-32">
                <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-stone-500 font-serif italic text-lg bg-stone-900/40 backdrop-blur-md p-6 rounded-full border border-stone-800/30 shadow-2xl"
                >
                    The Atmosphere recedes during your Reading...
                </motion.p>
            </div>
          )}
          <div className="lg:sticky lg:top-8 space-y-8">
            <AuraProfile archetype={archetype} vibeVector={localVibeVector} />
            <div>
              <h2 className="font-serif text-3xl italic text-stone-600 mb-4">The Atmosphere</h2>
              <SocialFeed posts={feedViewPosts} onInteraction={handleInteraction} />
              {feedViewPosts.length > 0 && !isRitualInProgress && (
                <div className="mt-8 flex justify-center pb-12">
                    <Button 
                        onClick={fetchMoreAtmosphere} 
                        variant="ghost" 
                        className="text-stone-500 hover:text-stone-300 hover:bg-stone-900/50 rounded-full px-8 border border-stone-800/30"
                        isLoading={isFetching}
                    >
                        Expand the Atmosphere
                    </Button>
                </div>
              )}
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
                  <Button variant="outline" size="icon" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900" aria-label="Open Grimoire">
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

        <Button onClick={() => fetchFeed()} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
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
