'use client';

import { Suspense } from 'react';
import { Sparkles } from 'lucide-react';
import FeedPageClient from '@/components/feed/FeedPageClient';

export default function FeedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
          <Sparkles className="w-12 h-12 text-accent animate-spin-slow" />
          <h2 className="text-2xl font-serif italic text-foreground">Tuning into the Ether...</h2>
        </div>
      }
    >
      <FeedPageClient />
    </Suspense>
  );
}
