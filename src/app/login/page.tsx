
'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { OAuthClient } from '@atproto/oauth-client';
import { CLIENT_ID } from '@/lib/bsky-oauth';

function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vector = searchParams.get('vector') || '';
  const archetype = searchParams.get('archetype') || '';

  const handleLogin = async () => {
    try {
      // Store the vibe vector and archetype in session storage to retrieve after login
      sessionStorage.setItem('vibeVector', vector);
      sessionStorage.setItem('archetype', archetype);

      const redirectUrl = `${window.location.origin}/auth/callback`;
      const oauthClient = new OAuthClient({
        pdsUrl: 'https://bsky.social',
        clientMetadata: {
          client_id: CLIENT_ID,
          redirect_uris: [redirectUrl],
          client_name: 'Aurascopes',
          logo_uri: `${window.location.origin}/logo.png`,
          token_endpoint_auth_method: 'none',
        },
      });

      // This will redirect the user to the BlueSky authorization page
      await oauthClient.login({
          // Scopes define the permissions your app is requesting
          // We need feed reading access.
          scopes: ['app.bsky.feed.read'], 
      });
    } catch (error) {
      console.error('Login failed:', error);
      // You could show a toast or error message here
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-secondary to-background flex items-center justify-center p-6 font-body">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      >
        <Card className="max-w-lg w-full bg-background/50 backdrop-blur-xl border-white/10 rounded-2xl shadow-2xl overflow-hidden">
          <CardHeader className="text-center p-8">
            <CardTitle className="text-3xl font-headline text-glow text-primary">Welcome to Aurascopes</CardTitle>
            <CardDescription className="text-foreground/70 mt-2">The Stars to Filter the Chaos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-8 pt-0">
            <div className="text-center text-foreground/80 space-y-4">
              <p>Your alignment is complete. You have shared your story with the cosmos.</p>
              <p>
                Aurascopes uses your unique energetic profile to curate a personalized feed of content from the decentralized social network, BlueSky. This is your signal in the noise.
              </p>
              <p className="font-bold text-primary/90">Connect to the ether and see what the universe has in store for you.</p>
            </div>
            <Button
              onClick={handleLogin}
              className="w-full py-6 bg-primary text-primary-foreground font-bold tracking-widest text-lg rounded-lg transition-all hover:bg-primary/90"
            >
              Login with BlueSky
            </Button>
            <p className="text-center text-xs text-foreground/40">
              You will be redirected to BlueSky to authorize this app.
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
