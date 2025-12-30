'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Post } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { motion } from 'framer-motion';
import ConstellationChart from './ConstellationChart';
import MiniTarotCard from './MiniTarotCard';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
        },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
    },
};

export default function GrimoirePageClient() {
    const [savedPosts, setSavedPosts] = useState<Post[]>([]);
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const storedPosts = localStorage.getItem('aurascopes-grimoire');
        if (storedPosts) {
            try {
                setSavedPosts(JSON.parse(storedPosts));
            } catch (e) {
                console.error("Failed to parse grimoire", e);
            }
        }
        setIsLoading(false);
    }, []);

    const handleRemovePost = useCallback((post: Post) => {
        setSavedPosts(prev => {
            const newSavedPosts = prev.filter(p => p.uri !== post.uri);
            localStorage.setItem('aurascopes-grimoire', JSON.stringify(newSavedPosts));
            return newSavedPosts;
        });
        toast({
            title: "Removed from Grimoire",
            description: "The card has been removed.",
            action: (
                <ToastAction
                    altText="Undo remove"
                    onClick={() => {
                        setSavedPosts(prev => {
                            if (prev.some(p => p.uri === post.uri)) return prev;
                            const newSavedPosts = [...prev, post];
                            localStorage.setItem('aurascopes-grimoire', JSON.stringify(newSavedPosts));
                            return newSavedPosts;
                        });
                    }}
                >
                    Undo
                </ToastAction>
            ),
        });
    }, [toast]);

    if (isLoading) {
        return <div className="p-8 text-center text-stone-500 font-serif">Summoning your collection...</div>;
    }

    return (
        <div className="relative flex w-full flex-col">
            <header className="relative z-10 w-full max-w-7xl mx-auto py-8 mb-4">
                <h1 className="font-serif text-5xl italic text-primary">Grimoire</h1>
                <p className="text-stone-500 mt-2">A collection of the energies you&apos;ve chosen to keep.</p>
            </header>

            <div className="relative z-10 w-full max-w-7xl mx-auto">
                {savedPosts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-stone-300 rounded-lg bg-white/30">
                        <Sparkles className="h-12 w-12 text-stone-300 mb-4" />
                        <p className="text-xl text-stone-600 font-serif italic mb-2">The Altar is empty.</p>
                        <p className="text-stone-500 mb-6">Visit the Dashboard to gather energy.</p>
                        <Button asChild variant="outline" className="border-stone-300 text-stone-600 hover:bg-white hover:text-stone-800">
                            <Link href="/dashboard">Return to Dashboard</Link>
                        </Button>
                    </div>
                ) : (
                    <TooltipProvider>
                        {/* Visualization */}
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            <ConstellationChart posts={savedPosts} />
                        </motion.div>

                        {/* Grid Layout - Masonry via Columns */}
                        <motion.div
                            className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6"
                            variants={containerVariants}
                            initial="hidden"
                            animate="visible"
                        >
                            {savedPosts.map((post) => (
                                <motion.div key={post.uri} variants={itemVariants} className="break-inside-avoid">
                                    <MiniTarotCard post={post} onRemove={handleRemovePost} />
                                </motion.div>
                            ))}
                        </motion.div>
                    </TooltipProvider>
                )}
            </div>
        </div>
    );
}
