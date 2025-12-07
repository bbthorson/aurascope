
'use client';

import { OAuthClient } from '@atproto/oauth-client';

// This is your application's DID, which can be found in your app's settings.
// It is public and acts as the client ID.
// We are using a placeholder for now. In a real scenario, you would create one.
const CLIENT_ID = 'did:plc:ewf7v7wu3ifqnes6h3kyh7n2'; 

const getOAuthClient = () => {
    if (typeof window === 'undefined') {
        // This function should only be called on the client-side
        throw new Error('OAuthClient can only be used in the browser.');
    }
    
    // The redirect URL must be registered in your BlueSky app settings
    const redirectUrl = `${window.location.origin}/auth/callback`;

    return new OAuthClient({
        pdsUrl: 'https://bsky.social',
        clientId: CLIENT_ID,
        redirectUrl: redirectUrl,
        clientMetadata: {
            name: 'Aurascopes',
            description: 'The Stars to Filter the Chaos. An experimental web app that reframes your digital content experience.',
            url: window.location.origin,
            logo: `${window.location.origin}/logo.png`, // Assuming a logo exists at this path
        }
    });
};

export const login = async (vibeVector: string, archetype: string) => {
    const client = getOAuthClient();
    // Store the vibe vector and archetype in session storage to retrieve after login
    sessionStorage.setItem('vibeVector', vibeVector);
    sessionStorage.setItem('archetype', archetype);

    // This will redirect the user to the BlueSky authorization page
    await client.login({
        // Scopes define the permissions your app is requesting
        // For now, we are not requesting any, so it's a read-only login.
        scopes: [], 
    });
};

export const handleCallback = async () => {
    const client = getOAuthClient();
    try {
        const token = await client.handleCallback();
        // For now, we are just logging the token to the console.
        // In a real app, you would store this token securely (e.g., in an httpOnly cookie)
        // to manage the user's session.
        console.log('Authentication successful. Token:', token);

        const vibeVector = sessionStorage.getItem('vibeVector');
        const archetype = sessionStorage.getItem('archetype');

        // Clean up session storage
        sessionStorage.removeItem('vibeVector');
        sessionStorage.removeItem('archetype');

        // Redirect to the dashboard with the original vibe vector and archetype
        window.location.href = `/dashboard?vector=${vibeVector || ''}&archetype=${archetype || ''}`;
        
    } catch (error) {
        console.error('OAuth callback error:', error);
        // Redirect to login page on error
        window.location.href = '/login';
    }
};
