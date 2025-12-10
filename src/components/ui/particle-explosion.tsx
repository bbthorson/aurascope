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
        {/* We position the explosion center roughly where the card modal 'Keep' button is.
            Since RitualCard is centered fixed, the button is roughly center-bottom of screen?
            Actually, the button is inside the card.
            To make it accurate, we'd need coordinates.

            For now, let's center it on the screen, assuming the card is centered.
        */}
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
    // const velocity = 50 + Math.random() * 100;

    // Target position (approximate based on nav location)
    // Desktop (Left): x: -45vw, y: -20vh (roughly)
    // Mobile (Bottom): x: 0, y: 45vh

    let targetX = 0;
    let targetY = 0;

    if (targetDirection === 'left') {
        // Fly towards left sidebar
        targetX = -window.innerWidth / 2 + 40; // 40px is half sidebar width roughly
        // Grimoire icon is roughly 3rd item down.
        // Let's just say it goes to the left edge.
        targetY = (Math.random() - 0.5) * 200;
    } else {
        // Fly towards bottom nav
        targetX = (Math.random() - 0.5) * 100;
        targetY = window.innerHeight / 2 - 40;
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
