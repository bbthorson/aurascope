'use client';

import { useState } from 'react';
import { motion, useMotionValue, useTransform, useAnimation } from 'framer-motion';
import { BookMarked, Share2, Info } from 'lucide-react';

import type { Post, VibeVector } from '@/types';
import TarotCard from '@/components/dashboard/TarotCard';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import Grimoire from '@/components/dashboard/Grimoire';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const cardVariants = {
  hidden: { opacity: 0, y: 50, scale: 0.9 },
  visible: (i: number) => ({
    opacity: 1,
    y: i * -8,
    scale: 1 - i * 0.04,
    transition: {
      type: 'spring',
      stiffness: 100,
      damping: 20,
    },
  }),
};

export default function DashboardClient({ initialPosts, vibeVector }: { initialPosts: Post[]; vibeVector: VibeVector }) {
  const [posts, setPosts] = useState(initialPosts);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [sharePost, setSharePost] = useState<Post | null>(null);

  const controls = useAnimation();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-30, 30]);
  const opacity = useTransform(x, [-200, 200], [0, 0]);

  const handleSwipe = async (direction: 'left' | 'right' | 'up') => {
    const swipedPost = posts[posts.length - 1];

    if (direction === 'right') {
      setSavedPosts(prev => [swipedPost, ...prev]);
    }
    
    if (direction === 'up') {
      setSharePost(swipedPost);
    }
    
    await controls.start({
      x: direction === 'left' ? -300 : direction === 'right' ? 300 : 0,
      y: direction === 'up' ? -300 : 0,
      opacity: 0,
      transition: { duration: 0.3 },
    });

    setPosts(prev => prev.slice(0, -1));

    controls.start({ x: 0, y: 0, opacity: 1, transition: { duration: 0 } });
    x.set(0);
  };
  
  if (!posts || posts.length === 0) {
    return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 text-center">
            <h2 className="text-3xl font-headline text-glow">The Ether is Quiet</h2>
            <p className="text-muted-foreground">You've seen all the cards for now. <br/> Come back later for a new reading.</p>
             <Dialog>
                <DialogTrigger asChild>
                    <Button variant="outline" size="icon" className="fixed bottom-16 right-6 z-20 h-14 w-14 rounded-full shadow-lg">
                        <BookMarked />
                    </Button>
                </DialogTrigger>
                <Grimoire savedPosts={savedPosts} />
            </Dialog>
        </div>
    )
  }

  const activePost = posts[posts.length - 1];

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-4">
        <div className="absolute top-6 left-6 z-20 text-left">
            <h1 className="font-headline text-3xl text-glow">Your Reading</h1>
            <p className="text-muted-foreground">Based on your chart, we pulled {initialPosts.length} cards from the ether.</p>
        </div>
        
        <div className="relative h-[60vh] w-full max-w-sm md:h-[70vh]">
            {posts.map((post, i) => (
                <motion.div
                    key={post.uri}
                    className="celestial-body h-full w-full animate-float"
                    style={{ willChange: 'transform' }}
                    custom={i}
                    initial="hidden"
                    animate="visible"
                    variants={cardVariants}
                >
                    {i === posts.length - 1 ? (
                        <motion.div
                            drag="x"
                            dragConstraints={{ left: 0, right: 0 }}
                            onDragEnd={(e, { offset }) => {
                                if (offset.x < -100) handleSwipe('left');
                                else if (offset.x > 100) handleSwipe('right');
                            }}
                            style={{ x, rotate, opacity }}
                            animate={controls}
                            className="h-full w-full"
                        >
                            <TarotCard post={post} vibeVector={vibeVector} />
                        </motion.div>
                    ) : (
                        <TarotCard post={post} vibeVector={vibeVector} isStacked />
                    )}
                </motion.div>
            ))}
        </div>
        
        <div className="absolute bottom-6 z-20 flex items-center gap-4">
            <Button onClick={() => handleSwipe('left')} variant="destructive" size="lg" className="rounded-full">Burn</Button>
            <Button onClick={() => handleSwipe('up')} variant="outline" size="lg" className="rounded-full">Share</Button>
            <Button onClick={() => handleSwipe('right')} variant="secondary" size="lg" className="rounded-full">Keep</Button>
        </div>
        
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="icon" className="fixed bottom-16 right-6 z-20 h-14 w-14 rounded-full shadow-lg">
                                <BookMarked />
                            </Button>
                        </DialogTrigger>
                        <Grimoire savedPosts={savedPosts} />
                    </Dialog>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Open Grimoire</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>

        <Dialog open={!!sharePost} onOpenChange={() => setSharePost(null)}>
            <DialogContent className="w-[90vw] max-w-md bg-background/80 backdrop-blur-md">
                <DialogHeader>
                    <DialogTitle className="font-headline text-2xl text-glow">Prophecy Image</DialogTitle>
                </DialogHeader>
                {sharePost && (
                    <div className="p-4">
                        <TarotCard post={sharePost} vibeVector={vibeVector} isStatic />
                    </div>
                )}
            </DialogContent>
        </Dialog>
    </div>
  );
}
