'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface ParticleExplosionProps {
  color: string;
  onComplete?: () => void;
  // Direction to fly: 'left' (desktop sidebar) or 'bottom' (mobile nav)
  targetDirection?: 'left' | 'bottom';
}

export default function ParticleExplosion({ color, onComplete, targetDirection = 'left' }: ParticleExplosionProps) {
  const [particles, setParticles] = useState<number[]>([]);

  useEffect(() => {
    // Generate random particles
    const count = 12;
    setParticles(Array.from({ length: count }, (_, i) => i));

    // Cleanup after animation
    const timer = setTimeout(() => {
      onComplete?.();
    }, 1000); // 1s duration

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0">
        {particles.map((i) => (
          <Particle
            key={i}
            index={i}
            color={color}
            targetDirection={targetDirection}
          />
        ))}
      </div>
    </div>
  );
}

function Particle({ color, targetDirection }: { index: number; color: string; targetDirection: 'left' | 'bottom' }) {
    // Randomize initial burst
    const angle = (Math.random() * 360 * Math.PI) / 180;

    // Safety check for window access
    const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1000;
    const winHeight = typeof window !== 'undefined' ? window.innerHeight : 1000;

    let targetX = 0;
    let targetY = 0;

    if (targetDirection === 'left') {
        // Fly towards left sidebar
        targetX = -winWidth / 2 + 40; // 40px is half sidebar width roughly
        targetY = (Math.random() - 0.5) * 200;
    } else {
        // Fly towards bottom nav
        targetX = (Math.random() - 0.5) * 100;
        targetY = winHeight / 2 - 40;
    }

    return (
        <motion.div
            className="absolute rounded-full"
            style={{
                backgroundColor: color,
                width: 4 + Math.random() * 6,
                height: 4 + Math.random() * 6,
            }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
                x: [0, Math.cos(angle) * 50, targetX],
                y: [0, Math.sin(angle) * 50, targetY],
                opacity: [1, 1, 0],
                scale: [1, 1.2, 0]
            }}
            transition={{
                duration: 0.8 + Math.random() * 0.4,
                ease: "easeOut",
                times: [0, 0.2, 1]
            }}
        />
    )
}
