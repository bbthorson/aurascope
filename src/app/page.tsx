
'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import AuraBackground from '@/components/dashboard/AuraBackground';
import SocialFeed from '@/components/community/SocialFeed';
import { FEED_DATA } from '@/lib/feed-data';

export default function LandingPage() {
  const router = useRouter();

  const vibeVector = {
    mars: 0.2,
    venus: 0.3,
    mercury: 0.5,
    moon: 0.4,
    saturn: 0.1,
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center p-4 md:p-8">
      <AuraBackground vibe={vibeVector} />
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center w-full max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="text-center lg:text-left"
        >
          <h1 className="font-headline text-6xl md:text-7xl text-primary text-glow">
            Aurascopes
          </h1>
          <p className="mt-4 text-lg md:text-xl text-foreground/80">
            The Stars to Filter the Chaos.
          </p>
          <p className="mt-8 max-w-prose mx-auto lg:mx-0 text-foreground/70">
            In the infinite noise of the digital cosmos, your attention is sacred. Aurascopes is an experimental lens that curates the ether for you. It uses a personalized psychographic profile—your unique "vibe"—to filter a real-time feed of posts from the decentralized social network, BlueSky.
          </p>
          <p className="mt-4 max-w-prose mx-auto lg:mx-0 text-foreground/70">
            First, we must tune the instrument.
          </p>
          <Button
            onClick={() => router.push('/calibration')}
            size="lg"
            className="mt-8 bg-primary/90 text-primary-foreground font-bold tracking-widest text-lg rounded-lg transition-all hover:bg-primary/100 hover:scale-105"
          >
            Begin The Calibration
          </Button>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
        >
          <div className="text-center mb-4">
             <h2 className="font-headline text-2xl text-primary text-glow">Live from the Atmosphere</h2>
          </div>
          <SocialFeed posts={FEED_DATA} />
        </motion.div>
      </div>
    </main>
  );
}
