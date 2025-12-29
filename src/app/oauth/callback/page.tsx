'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from '@/lib/session-context';
import { useToast } from '@/hooks/use-toast';
import { Sparkles } from 'lucide-react';

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { finalizeOAuth } = useSession() as any; // We'll add this soon
  const { toast } = useToast();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const handleCallback = async () => {
      try {
        if (finalizeOAuth) {
          await finalizeOAuth(searchParams);
          router.replace('/horoscope');
        } else {
          throw new Error('Session context not ready');
        }
      } catch (error) {
        console.error('OAuth callback failed:', error);
        toast({
          variant: 'destructive',
          title: 'Authentication Failed',
          description: 'Could not complete the handshake with Bluesky.',
        });
        router.replace('/login');
      }
    };

    handleCallback();
  }, [finalizeOAuth, router, searchParams, toast]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-primary gap-4">
      <Sparkles className="w-12 h-12 animate-spin-slow text-primary" />
      <h1 className="text-2xl font-serif italic">Finalizing Connection...</h1>
      <p className="text-stone-500">Aligning your aura with the ether.</p>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-primary gap-4">
        <Sparkles className="w-12 h-12 animate-spin-slow text-primary" />
        <h1 className="text-2xl font-serif italic">Loading...</h1>
      </div>
    }>
      <OAuthCallbackContent />
    </Suspense>
  );
}
