'use client';

import { Suspense } from 'react';
import { Sparkles } from 'lucide-react';
import AurascopePageClient from '@/components/aurascope/AurascopePageClient';

export default function AurascopePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
          <Sparkles className="w-12 h-12 text-accent animate-spin-slow" />
          <h2 className="text-2xl font-serif italic text-foreground">Consulting the Stars...</h2>
        </div>
      }
    >
      <AurascopePageClient />
    </Suspense>
  );
}
