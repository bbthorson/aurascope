'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session-context';
import { Sparkles } from 'lucide-react';

function OAuthCallbackContent() {
  const router = useRouter();
  const { session } = useSession();
  const redirected = useRef(false);

  // SessionProvider's init() already processes the OAuth callback automatically.
  // We just wait for the session to appear, then redirect.
  useEffect(() => {
    if (redirected.current) return;
    if (session) {
      redirected.current = true;
      router.replace('/aurascope');
    }
  }, [session, router]);

  // Timeout fallback: if no session after 10s, redirect to login
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!redirected.current) {
        redirected.current = true;
        router.replace('/login');
      }
    }, 10000);
    return () => clearTimeout(timeout);
  }, [router]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-primary gap-4">
      <Sparkles className="w-12 h-12 animate-spin-slow text-primary" />
      <h1 className="text-2xl font-serif italic">Finalizing Connection...</h1>
      <p className="text-muted-foreground">Aligning your aura with the ether.</p>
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
