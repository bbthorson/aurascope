'use client';

import { motion } from 'framer-motion';
import type { VibeVector } from '@/types';
import { cn } from '@/lib/utils';
import { memo, useMemo } from 'react';

const planetColors: { [key in keyof VibeVector]: string } = {
  mars: 'hsl(var(--mars))',
  venus: 'hsl(var(--venus))',
  mercury: 'hsl(var(--mercury))',
  moon: 'hsl(var(--moon))',
  saturn: 'hsl(var(--saturn))',
};

function AuraBackground({ vibe, isFullScreen = false }: { vibe: VibeVector; isFullScreen?: boolean }) {
  const gradient = useMemo(() => {
    const totalVibe = Object.values(vibe).reduce((sum, val) => sum + val, 0);
    if (totalVibe === 0) return 'hsl(var(--primary)) 0%, hsl(var(--accent)) 100%';

    const stops = Object.entries(vibe)
      .filter(([, value]) => value > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([planet]) => planetColors[planet as keyof VibeVector]);

    if (stops.length === 1) {
      return `${stops[0]} 0%, ${stops[0]} 100%`;
    }

    return stops.join(', ');
  }, [vibe]);
  
  return (
    <motion.div
      className={cn("fixed inset-0 z-0 overflow-hidden", isFullScreen && "transition-opacity duration-1000")}
      initial={isFullScreen ? { opacity: 0, scale: 0.2 } : { opacity: 1, scale: 1 }}
      animate={isFullScreen ? { opacity: 1, scale: 1 } : {}}
      transition={isFullScreen ? { duration: 1.5, ease: [0.22, 1, 0.36, 1] } : {}}
    >
      <motion.div
        // Optimization: Use direct filter: blur() instead of backdrop-filter.
        // backdrop-filter forces expensive composition repaints on every animation frame.
        className="absolute -inset-1/2 blur-3xl"
        initial={false}
        style={{
          background: `radial-gradient(ellipse at center, ${gradient})`,
        }}
        animate={{
          scale: [1, 1.2, 1],
          rotate: [0, -10, 0],
          opacity: [0.1, 0.2, 0.1],
        }}
        transition={{
          scale: { duration: 20, repeat: Infinity, ease: "easeInOut" },
          rotate: { duration: 20, repeat: Infinity, ease: "easeInOut" },
          opacity: { duration: 20, repeat: Infinity, ease: "easeInOut" },
        }}
      />
      <div className="absolute inset-0 bg-background/50"></div>
    </motion.div>
  );
}

export default memo(AuraBackground);
