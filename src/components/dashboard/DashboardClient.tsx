
'use client';

import { useState } from 'react';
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


export default function DashboardClient({ initialPosts, vibeVector }: { initialPosts: Post[]; vibeVector: VibeVector }) {
  const [posts] = useState(initialPosts);
  const [savedPosts] = useState<Post[]>([]);
  const router = useRouter();

  if (!posts || posts.length === 0) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-4 text-center">
        <h2 className="text-3xl font-headline text-glow">The Ether is Quiet</h2>
        <p className="text-muted-foreground">You've seen all there is to see for now. <br /> Come back later for a new reading.</p>
        <Button onClick={() => router.push('/calibration')} variant="outline" className="mt-4">
          <RefreshCw className="mr-2 h-4 w-4" />
          Recalibrate
        </Button>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <div className="absolute top-6 left-6 z-20 text-left">
        <h1 className="font-headline text-3xl text-glow">Your Reading</h1>
        <p className="text-muted-foreground">A transmission from the cosmos, just for you.</p>
      </div>
      
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-7xl pt-24"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {posts.map((post) => (
          <motion.div key={post.uri} variants={itemVariants}>
            <TarotCard post={post} vibeVector={vibeVector} />
          </motion.div>
        ))}
      </motion.div>
      
      <div className="absolute bottom-6 z-20 flex items-center gap-4">
        <Dialog>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="icon" className="rounded-full">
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

         <Button onClick={() => router.push('/calibration')} variant="outline" className="rounded-full">
          <RefreshCw className="mr-2 h-4 w-4" />
          Recalibrate
        </Button>
      </div>
    </div>
  );
}
