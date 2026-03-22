'use client';

import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { PlanetKey } from '@/types';

export default function FeedEndState({ sessionDelta }: { sessionDelta: Partial<Record<PlanetKey, number>> }) {
  const shifts = Object.entries(sessionDelta) as [PlanetKey, number][];
  const hasShifts = shifts.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="flex flex-col items-center gap-4 py-12 text-center"
    >
      <Sparkles className="w-6 h-6 text-accent/60" />
      <p className="text-sm font-serif italic text-muted-foreground">
        You&apos;ve reached the edge of today&apos;s ether.
      </p>
      {hasShifts && (
        <div className="flex flex-wrap justify-center gap-2 mt-2">
          {shifts.map(([planet, delta]) => (
            <span
              key={planet}
              className="text-[10px] tracking-widest uppercase text-muted-foreground/80 px-2 py-1 rounded-full border border-border/50 bg-white/5"
            >
              {planet} {delta > 0 ? '+' : ''}{(delta * 100).toFixed(0)}%
            </span>
          ))}
        </div>
      )}
      <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground/50 mt-2">
        Come back later for new transmissions
      </p>
    </motion.div>
  );
}
