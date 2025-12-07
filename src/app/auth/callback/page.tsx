
'use client';

import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { CLIENT_ID } from '@/lib/bsky-oauth';


export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const finishLogin = async () => {
        try {
            const { OAuthClient } = await import('@atproto/oauth-client');
            const oauthClient = new OAuthClient({
                pdsUrl: 'https://bsky.social',
                clientMetadata: {
                    client_id: CLIENT_ID,
                    redirect_uris: [`${window.location.origin}/auth/callback`],
                    client_name: 'Aurascopes',
                    logo_uri: `${window.location.origin}/logo.png`,
                    token_endpoint_auth_method: 'none',
                },
            });
            await oauthClient.handleCallback();
            
            const vibeVector = sessionStorage.getItem('vibeVector');
            const archetype = sessionStorage.getItem('archetype');

            // Clean up session storage
            sessionStorage.removeItem('vibeVector');
            sessionStorage.removeItem('archetype');

            // Redirect to the dashboard with the original vibe vector and archetype
            router.replace(`/dashboard?vector=${vibeVector || ''}&archetype=${archetype || ''}`);
        } catch (error) {
            console.error('OAuth callback error:', error);
            // Redirect to login page on error
            router.replace('/login');
        }
    }
    
    finishLogin();
  }, [router]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-secondary to-background flex flex-col items-center justify-center p-6 text-primary">
        <Sparkles className="w-12 h-12 mx-auto animate-spin-slow" />
        <p className="font-serif text-lg mt-4 italic">Authenticating with the cosmos...</p>
    </div>
  );
}
