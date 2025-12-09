
import { Post, VibeVector } from '@/types';
import DashboardClient from '@/components/dashboard/DashboardClient';
import SocialFeed from '@/components/community/SocialFeed';
import TarotCard from '@/components/dashboard/TarotCard';
import Grimoire from '@/components/dashboard/Grimoire';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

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

    const mockVibeVector: VibeVector = {
        mars: 0.8,
        venus: 0.2,
        mercury: 0.1,
        moon: 0.5,
        saturn: 0.3,
    };

    return (
        <div className="p-8 bg-stone-100 min-h-screen space-y-8">
            <h1 className="text-3xl font-bold">UI Verification</h1>

            <section className="space-y-4">
                <h2 className="text-xl font-semibold">Tarot Card (Front & Back)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <TarotCard post={mockPost} />
                    <TarotCard post={{...mockPost, planet_label: 'Venus'}} />
                </div>
            </section>

            <section className="space-y-4">
                <h2 className="text-xl font-semibold">Social Feed</h2>
                <div className="max-w-md">
                    <SocialFeed posts={[
                        { post: {
                            uri: mockPost.uri,
                            cid: 'cid',
                            author: mockPost.author,
                            record: { text: mockPost.text, createdAt: mockPost.created_at } as any,
                            indexedAt: mockPost.created_at,
                            likeCount: 10,
                            replyCount: 2,
                            repostCount: 5,
                        } }
                    ]} />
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
