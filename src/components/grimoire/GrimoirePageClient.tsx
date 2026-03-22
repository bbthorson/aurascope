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
import { useSession } from '@/lib/session-context';
import { listGrimoire, deleteFromGrimoire, type GrimoireEntry } from '@/lib/lexicon-client';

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
    const [grimoireRkeys, setGrimoireRkeys] = useState<Map<string, string>>(new Map());
    const { toast } = useToast();
    const { session, agent } = useSession();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function loadGrimoire() {
            // Try PDS first
            if (agent && session) {
                try {
                    const entries = await listGrimoire(agent, session.did);
                    if (entries.length > 0) {
                        const rkeys = new Map<string, string>();
                        const posts: Post[] = entries.map((e: GrimoireEntry) => {
                            rkeys.set(e.postUri, e.rkey);
                            return {
                                uri: e.postUri,
                                text: '',
                                planet_label: e.planetLabel as Post['planet_label'],
                                vibe_score: e.vibeScore ?? 0,
                                resonance_explanation: e.resonanceExplanation ?? '',
                                created_at: e.savedAt,
                                author: { handle: '' },
                            };
                        });
                        setGrimoireRkeys(rkeys);

                        // Merge with localStorage for full post data
                        const storedPosts = localStorage.getItem('aurascopes-grimoire');
                        if (storedPosts) {
                            try {
                                const localPosts: Post[] = JSON.parse(storedPosts);
                                const localMap = new Map(localPosts.map(p => [p.uri, p]));
                                const merged = posts.map(p => localMap.get(p.uri) ?? p);
                                setSavedPosts(merged);
                                setIsLoading(false);
                                return;
                            } catch { /* fall through */ }
                        }
                        setSavedPosts(posts);
                        setIsLoading(false);
                        return;
                    }
                } catch { /* fall through to localStorage */ }
            }

            // Fall back to localStorage
            const storedPosts = localStorage.getItem('aurascopes-grimoire');
            if (storedPosts) {
                try {
                    setSavedPosts(JSON.parse(storedPosts));
                } catch (e) {
                    console.error("Failed to parse grimoire", e);
                }
            }
            setIsLoading(false);
        }

        loadGrimoire();
    }, [agent, session]);

    const handleRemovePost = useCallback((post: Post) => {
        setSavedPosts(prev => {
            const newSavedPosts = prev.filter(p => p.uri !== post.uri);
            localStorage.setItem('aurascopes-grimoire', JSON.stringify(newSavedPosts));
            return newSavedPosts;
        });
        // Delete from PDS in background
        const rkey = grimoireRkeys.get(post.uri);
        if (agent && rkey) {
            deleteFromGrimoire(agent, rkey).catch(() => {});
        }
        toast({
            title: "Removed from Grimoire",
            description: "The card has been removed.",
        });
    }, [toast, agent, grimoireRkeys]);

    if (isLoading) {
        return <div className="p-8 text-center text-muted-foreground font-serif">Summoning your collection...</div>;
    }

    return (
        <div className="relative flex w-full flex-col">
            <header className="relative z-10 w-full max-w-7xl mx-auto py-8 mb-4">
                <h1 className="font-serif text-5xl italic text-primary">Grimoire</h1>
                <p className="text-muted-foreground mt-2">A collection of the energies you&apos;ve chosen to keep.</p>
            </header>

            <div className="relative z-10 w-full max-w-7xl mx-auto">
                {savedPosts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-lg bg-card/30">
                        <Sparkles className="h-12 w-12 text-muted-foreground mb-4" />
                        <p className="text-xl text-foreground/80 font-serif italic mb-2">The Altar is empty.</p>
                        <p className="text-muted-foreground mb-6">Visit the Dashboard to gather energy.</p>
                        <Button asChild variant="outline" className="border-border text-muted-foreground hover:bg-white/10 hover:text-foreground">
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
