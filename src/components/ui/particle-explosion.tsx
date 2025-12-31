'use client';

import { motion } from 'framer-motion';
import { useEffect, useState, memo } from 'react';

interface ParticleExplosionProps {
  color: string;
  onComplete?: () => void;
  // Direction to fly: 'left' (desktop sidebar) or 'bottom' (mobile nav)
  targetDirection?: 'left' | 'bottom';
}

interface ParticleData {
  id: number;
  angle: number;
  size: number;
  duration: number;
  targetX: number;
  targetY: number;
}

export default function ParticleExplosion({ color, onComplete, targetDirection = 'left' }: ParticleExplosionProps) {
  // Optimization: Initialize particles lazily to avoid double-render and hydration issues.
  // Since this component is conditionally rendered only after user interaction (client-side),
  // we can safely access window in the initializer.
  const [particles] = useState<ParticleData[]>(() => {
    if (typeof window === 'undefined') return [];

    const count = 12;
    const winWidth = window.innerWidth;
    const winHeight = window.innerHeight;

    return Array.from({ length: count }, (_, i) => {
      const angle = (Math.random() * 360 * Math.PI) / 180;
      const targetOffset = (Math.random() - 0.5) * (targetDirection === 'left' ? 200 : 100);

      let targetX = 0;
      let targetY = 0;

      if (targetDirection === 'left') {
          // Fly towards left sidebar
          targetX = -winWidth / 2 + 40;
          targetY = targetOffset;
      } else {
          // Fly towards bottom nav
          targetX = targetOffset;
          targetY = winHeight / 2 - 40;
      }

      return {
        id: i,
        angle,
        size: 4 + Math.random() * 6,
        duration: 0.8 + Math.random() * 0.4,
        targetX,
        targetY
      };
    });
  });

  useEffect(() => {
    // Cleanup after animation
    const timer = setTimeout(() => {
      onComplete?.();
    }, 1200); // Slightly longer than max duration to be safe

    return () => clearTimeout(timer);
  }, [onComplete]);

  if (particles.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0">
        {particles.map((p) => (
          <Particle
            key={p.id}
            data={p}
            color={color}
          />
        ))}
      </div>
    </div>
  );
}

// Memoized Particle component
const Particle = memo(function Particle({
  data,
  color,
}: {
  data: ParticleData;
  color: string;
}) {
    const { angle, size, duration, targetX, targetY } = data;

    return (
        <motion.div
            className="absolute rounded-full"
            style={{
                backgroundColor: color,
                width: size,
                height: size,
            }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
                x: [0, Math.cos(angle) * 50, targetX],
                y: [0, Math.sin(angle) * 50, targetY],
                opacity: [1, 1, 0],
                scale: [1, 1.2, 0]
            }}
            transition={{
                duration: duration,
                ease: "easeOut",
                times: [0, 0.2, 1]
            }}
        />
    )
});
