'use client';

import { useState } from 'react';
import { Post } from '@/types';

import TarotCard from '@/components/dashboard/TarotCard';
import Grimoire from '@/components/dashboard/Grimoire';
import CardDeck from '@/components/dashboard/CardDeck';
import MiniTarotCard from '@/components/grimoire/MiniTarotCard';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';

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

    const [deckCards, setDeckCards] = useState(mockCards);

    const handleKeep = () => {
        // alert("Keep swiped");
        setDeckCards(prev => prev.slice(1));
    };

    const handleRelease = () => {
        // alert("Release swiped");
        setDeckCards(prev => prev.slice(1));
    };

    return (
        <div className="p-8 bg-stone-100 min-h-screen space-y-8">
            <h1 className="text-3xl font-bold">UI Verification</h1>

            <section className="space-y-4 relative min-h-[500px] border p-4 bg-stone-200/20 rounded-xl">
                <h2 className="text-xl font-semibold">Daily Draw Ritual</h2>
                <p className="text-sm text-stone-500 mb-4">Swipe the deck to keep (right) or release (left).</p>
                <div className="flex items-center justify-center">
                    <CardDeck
                        cards={deckCards}
                        onKeep={handleKeep}
                        onRelease={handleRelease}
                    />
                </div>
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

            <section className="space-y-4">
                <h2 className="text-xl font-semibold">Mini Tarot Card (with Tooltips)</h2>
                <TooltipProvider>
                    <div className="w-64">
                         <MiniTarotCard post={mockPost} onRemove={() => console.log("remove")} />
                    </div>
                </TooltipProvider>
            </section>
        </div>
    );
}
