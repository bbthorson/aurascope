'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { getPlanetDetails } from '@/lib/planet-utils';
import type { Post } from '@/types';

interface CardDeckProps {
    cards: Post[];
    onCardClick: (index: number) => void;
}

export default function CardDeck({ cards, onCardClick }: CardDeckProps) {
    if (cards.length === 0) return null;

    // We only show up to 3 cards for the visual stack
    const displayCards = cards.slice(0, 3);

    return (
        <div className="relative w-full max-w-sm mx-auto aspect-[2/3] flex items-center justify-center">
            {displayCards.map((card, index) => {
                // index 0: top
                const details = getPlanetDetails(card.planet_label);
                const PlanetIcon = details.icon;

                // Tailwind doesn't support dynamic class names like `text-${color}` unless safelisted.
                // We'll use inline styles or specific mappings if needed.
                // However, `planet-utils` defined colors like `red-500`.
                // We can use style={{ color: ... }} but `red-500` is a class name part, not a color value.
                // We will rely on the `style` prop for specific coloring or map it.
                // Actually, the previous implementation used `text-${details.color}` which is risky.
                // Let's use the explicit `style` property from details or CSS variables if available.
                // Looking at globals.css, we have --mars, --venus etc.

                // Construct a color value. `details.color` is like `red-500`.
                // We'll trust that `planet-utils` has valid tailwind colors.
                // To be safe, let's use the CSS variables defined in globals.css for the icon color if possible,
                // OR just accept that we might need to safelist colors or use a lookup.

                // Let's try to use the CSS variable based on the planet label (lowercase).
                const planetVar = `--${card.planet_label.toLowerCase()}`;

                return (
                    <motion.div
                        key={card.uri}
                        className="absolute w-full h-full cursor-pointer"
                        style={{
                            zIndex: displayCards.length - index,
                        }}
                        initial={{ scale: 0.9, y: 20, rotate: 0 }}
                        animate={{
                            scale: 1 - index * 0.05,
                            y: index * 10,
                            rotate: index % 2 === 0 ? index * 2 : -index * 2,
                        }}
                        whileHover={index === 0 ? {
                            y: -10,
                            scale: 1.02,
                            transition: { duration: 0.3 }
                        } : {}}
                        onClick={() => {
                            if (index === 0) onCardClick(index);
                        }}
                    >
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

                             {/* Glowing border effect for top card */}
                             {index === 0 && (
                                <div
                                    className="absolute inset-0 border-2 rounded-xl animate-pulse"
                                    style={{
                                        borderColor: `hsl(var(${planetVar}) / 0.5)`,
                                        boxShadow: `0 0 15px hsl(var(${planetVar}) / 0.3)`
                                    }}
                                ></div>
                             )}
                        </Card>
                    </motion.div>
                );
            })}
             <div className="absolute -bottom-12 text-center w-full">
                <p className="text-stone-500 text-sm font-serif italic">
                    {cards.length} card{cards.length !== 1 ? 's' : ''} remaining
                </p>
                <p className="text-xs text-stone-600 mt-1">Tap to draw</p>
            </div>
        </div>
    );
}
