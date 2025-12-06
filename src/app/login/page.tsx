
'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';

function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vector = searchParams.get('vector');

  const handleLogin = () => {
    router.push(`/dashboard?vector=${vector || ''}`);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-900 to-black flex items-center justify-center p-6 font-body">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      >
        <Card className="max-w-md w-full bg-black/20 backdrop-blur-xl border-white/10 rounded-2xl shadow-2xl overflow-hidden">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-headline text-glow">Welcome to Aurascopes</CardTitle>
            <CardDescription className="text-white/60">The Stars to Filter the Chaos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-8">
            <div className="text-center text-white/80 space-y-4">
              <p>You have calibrated your Aura. Now, let's connect to the cosmos.</p>
              <p>
                Aurascopes uses your unique astrological profile to curate a personalized feed of content from the decentralized social network, BlueSky.
              </p>
              <p className="font-bold text-primary">See what the universe has in store for you.</p>
            </div>
            <Button
              onClick={handleLogin}
              className="w-full py-6 bg-blue-500 hover:bg-blue-400 text-white font-bold tracking-widest text-lg rounded-lg transition-all"
            >
              Login with BlueSky
            </Button>
            <p className="text-center text-xs text-white/40">
              This is a demo. No real BlueSky account is required.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
    return (
      <Suspense fallback={<div className="flex h-screen items-center justify-center bg-background text-primary">Conjuring the login portal...</div>}>
        <Login />
      </Suspense>
    );
}
