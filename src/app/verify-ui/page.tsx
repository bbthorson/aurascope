'use client';

import { useState } from 'react';
import { Post } from '@/types';

import SocialFeed from '@/components/community/SocialFeed';
import TarotCard from '@/components/dashboard/TarotCard';
import Grimoire from '@/components/dashboard/Grimoire';
import CardDeck from '@/components/dashboard/CardDeck';
import RitualCard from '@/components/dashboard/RitualCard';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AnimatePresence } from 'framer-motion';

export default function VerifyUI() {
    const mockPost: Post = {
        uri: 'at://did:plc:mock/app.bsky.feed.post/123',
        text: 'This is a mock post for verification purposes. It has enough text to look like a real post.',
        planet_label: 'Mars',
        vibe_score: 0.8,
        created_at: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
        author: {
            handle: 'mock.user',
            displayName: 'Mock User',
            avatar: 'https://picsum.photos/200',
        },
    };

    const mockCards: Post[] = [
        { ...mockPost, uri: '1', planet_label: 'Mars' },
        { ...mockPost, uri: '2', planet_label: 'Venus' },
        { ...mockPost, uri: '3', planet_label: 'Mercury' },
        { ...mockPost, uri: '4', planet_label: 'Moon' },
    ];

    const [activeCardIndex, setActiveCardIndex] = useState<number | null>(null);

    return (
        <div className="p-8 bg-stone-100 min-h-screen space-y-8">
            <h1 className="text-3xl font-bold">UI Verification</h1>

            <section className="space-y-4 relative min-h-[500px] border p-4 bg-stone-200/20 rounded-xl">
                <h2 className="text-xl font-semibold">Daily Draw Ritual</h2>
                <p className="text-sm text-stone-500 mb-4">Click the deck to open the ritual modal.</p>
                <div className="flex items-center justify-center">
                    <CardDeck
                        cards={mockCards}
                        onCardClick={(index) => setActiveCardIndex(index)}
                    />
                </div>

                <AnimatePresence>
                    {activeCardIndex !== null && (
                        <RitualCard
                            post={mockCards[activeCardIndex]}
                            onKeep={() => {
                                alert("Keep clicked");
                                setActiveCardIndex(null);
                            }}
                            onRelease={() => {
                                alert("Release clicked");
                                setActiveCardIndex(null);
                            }}
                        />
                    )}
                </AnimatePresence>
            </section>

            <section className="space-y-4">
                <h2 className="text-xl font-semibold">Tarot Card (Front & Back)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <TarotCard post={mockPost} />
                    <TarotCard post={{ ...mockPost, planet_label: 'Venus' }} />
                </div>
            </section>

             <section className="space-y-4">
                <h2 className="text-xl font-semibold">Grimoire</h2>
                <Dialog>
                    <DialogTrigger asChild>
                        <Button>Open Grimoire</Button>
                    </DialogTrigger>
                    <Grimoire savedPosts={[mockPost]} />
                </Dialog>
            </section>
        </div>
    );
}
