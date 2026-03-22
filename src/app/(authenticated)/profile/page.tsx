'use client';

import { Suspense } from 'react';
import { Sparkles } from 'lucide-react';
import ProfilePageClient from '@/components/profile/ProfilePageClient';

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
          <Sparkles className="w-12 h-12 text-accent animate-spin-slow" />
          <h2 className="text-2xl font-serif italic text-foreground">Loading your aura...</h2>
        </div>
      }
    >
      <ProfilePageClient />
    </Suspense>
  );
}
