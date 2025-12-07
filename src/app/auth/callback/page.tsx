
'use client';

import { useEffect } from 'react';
import { handleCallback } from '@/lib/bsky-oauth';
import { Sparkles } from 'lucide-react';

export default function AuthCallbackPage() {
  useEffect(() => {
    handleCallback();
  }, []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-secondary to-background flex flex-col items-center justify-center p-6 text-primary">
        <Sparkles className="w-12 h-12 mx-auto animate-spin-slow" />
        <p className="font-serif text-lg mt-4 italic">Authenticating with the cosmos...</p>
    </div>
  );
}
