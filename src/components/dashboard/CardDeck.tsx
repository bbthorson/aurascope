'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { getPlanetDetails } from '@/lib/planet-utils';
import type { Post } from '@/types';
import SwipeableCard from '@/components/dashboard/SwipeableCard';
import { memo } from 'react';

interface CardDeckProps {
    cards: Post[];
    onKeep: (post: Post) => void;
    onRelease: (post: Post) => void;
}

const StaticCardBack = memo(function StaticCardBack({ planetLabel }: { planetLabel: string }) {
    const details = getPlanetDetails(planetLabel);
    const PlanetIcon = details.icon;
    const planetVar = `--${planetLabel.toLowerCase()}`;

    return (
        <Card className={`w-full h-full bg-stone-900 border-stone-800 shadow-xl flex items-center justify-center relative overflow-hidden`}>
            <div className="absolute inset-0 bg-grid-slate-900/[0.05] opacity-50"></div>
            {/* Decorative back pattern */}
            <div className="absolute inset-4 border-2 border-stone-800 opacity-50 rounded-lg"></div>
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
                <PlanetIcon
                    className="w-32 h-32"
                    style={{ color: `hsl(var(${planetVar}))` }}
                />
            </div>
        </Card>
    );
});

const CardDeck = memo(function CardDeck({ cards, onKeep, onRelease }: CardDeckProps) {
    if (cards.length === 0) return null;

    // We only show up to 3 cards for the visual stack
    const displayCards = cards.slice(0, 3);

    return (
        <div className="relative w-full max-w-sm mx-auto aspect-[2/3] flex items-center justify-center">
            {displayCards.map((card, index) => {
                // Top card is the interactive SwipeableCard
                if (index === 0) {
                    return (
                        <div
                            key={card.uri}
                            className="absolute w-full h-full"
                            style={{ zIndex: 10 }}
                        >
                            <SwipeableCard
                                post={card}
                                onKeep={onKeep}
                                onRelease={onRelease}
                            />
                        </div>
                    );
                }

                // Background cards (Visual Stack)
                return (
                    <motion.div
                        key={card.uri}
                        aria-hidden="true"
                        className="absolute w-full h-full"
                        style={{
                            zIndex: displayCards.length - index,
                        }}
                        initial={{ scale: 0.9, y: 20, rotate: 0 }}
                        animate={{
                            scale: 1 - index * 0.05,
                            y: index * 10,
                            rotate: index % 2 === 0 ? index * 2 : -index * 2,
                        }}
                    >
                        <StaticCardBack planetLabel={card.planet_label} />
                    </motion.div>
                );
            })}
             <div className="absolute -bottom-12 text-center w-full" aria-live="polite" aria-atomic="true">
                <p className="text-stone-500 text-sm font-serif italic">
                    {cards.length} card{cards.length !== 1 ? 's' : ''} remaining
                </p>
            </div>
        </div>
    );
});

export default CardDeck;
