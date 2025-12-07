
'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BookMarked, RefreshCw } from 'lucide-react';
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


export default function DashboardClient({ initialPosts, vibeVector, feedPosts, archetype }: { initialPosts: Post[]; vibeVector: VibeVector; feedPosts: any[], archetype: string }) {
  const [posts] = useState(initialPosts);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const router = useRouter();
  const { toast } = useToast();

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

  if (!posts || posts.length === 0) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4 text-center">
        <h2 className="text-3xl font-headline text-glow">The Ether is Quiet</h2>
        <p className="text-muted-foreground">You've seen all there is to see for now. <br /> Come back later for a new reading.</p>
        <Button onClick={() => router.push('/calibration')} variant="outline" className="mt-4 bg-transparent border-stone-800 text-stone-800 hover:bg-stone-800 hover:text-white">
          <RefreshCw className="mr-2 h-4 w-4" />
          Recalibrate
        </Button>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col p-4 sm:p-6 md:p-8">
      <header className="relative z-10 w-full max-w-7xl mx-auto py-8">
        <h1 className="font-serif text-5xl italic">Your Reading</h1>
        <p className="text-stone-500 mt-2">A transmission from the cosmos, curated for your unique resonance.</p>
      </header>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 w-full max-w-7xl mx-auto gap-16">
        {/* Left Column: The Reading */}
        <motion.div 
          className="flex flex-col gap-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {posts.map((post) => (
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

         <Button onClick={() => router.push('/calibration')} variant="outline" className="rounded-full bg-white/30 backdrop-blur-sm border-stone-800/20 text-stone-600 hover:bg-white/80 hover:text-stone-900">
          <RefreshCw className="mr-2 h-4 w-4" />
          Recalibrate
        </Button>
      </footer>
    </div>
  );
}
