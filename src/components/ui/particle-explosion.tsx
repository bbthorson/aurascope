'use client';

import { motion } from 'framer-motion';
import { useEffect, useState, memo, useMemo } from 'react';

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
  targetOffset: number; // Random offset for Y (left) or X (bottom)
}

export default function ParticleExplosion({ color, onComplete, targetDirection = 'left' }: ParticleExplosionProps) {
  // Restore hydration safety: Start with empty array
  const [particles, setParticles] = useState<ParticleData[]>([]);

  useEffect(() => {
    // Generate random particles once on mount (client-only)
    // This ensures no hydration mismatch for the parent component
    const count = 12;
    const newParticles = Array.from({ length: count }, (_, i) => ({
      id: i,
      angle: (Math.random() * 360 * Math.PI) / 180,
      size: 4 + Math.random() * 6,
      duration: 0.8 + Math.random() * 0.4,
      targetOffset: (Math.random() - 0.5) * (targetDirection === 'left' ? 200 : 100)
    }));

    setParticles(newParticles);

    // Cleanup after animation
    const timer = setTimeout(() => {
      onComplete?.();
    }, 1200);

    return () => clearTimeout(timer);
  }, [onComplete, targetDirection]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0">
        {particles.map((p) => (
          <Particle
            key={p.id}
            data={p}
            color={color}
            targetDirection={targetDirection}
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
  targetDirection
}: {
  data: ParticleData;
  color: string;
  targetDirection: 'left' | 'bottom'
}) {
    const { angle, size, duration, targetOffset } = data;

    // Optimization: Calculate target position synchronously using useMemo
    // Safe because Particle is only rendered by the parent's useEffect (client-only)
    // This prevents the particles from rendering at (0,0) then jumping to position
    const targetPos = useMemo(() => {
        // Fallback just in case, though this component should only mount on client
        if (typeof window === 'undefined') return { x: 0, y: 0 };

        const winWidth = window.innerWidth;
        const winHeight = window.innerHeight;

        if (targetDirection === 'left') {
            // Fly towards left sidebar
            return {
                x: -winWidth / 2 + 40,
                y: targetOffset
            };
        } else {
            // Fly towards bottom nav
            return {
                x: targetOffset,
                y: winHeight / 2 - 40
            };
        }
    }, [targetDirection, targetOffset]);

    return (
        <motion.div
            className="absolute rounded-full"
            style={{
                backgroundColor: color,
                width: size,
                height: size,
            }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={targetPos.x !== 0 || targetPos.y !== 0 ? {
                x: [0, Math.cos(angle) * 50, targetPos.x],
                y: [0, Math.sin(angle) * 50, targetPos.y],
                opacity: [1, 1, 0],
                scale: [1, 1.2, 0]
            } : {}}
            transition={{
                duration: duration,
                ease: "easeOut",
                times: [0, 0.2, 1]
            }}
        />
    )
});
