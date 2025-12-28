/**
 * @fileoverview AT Protocol OAuth Configuration
 */

export const PUBLIC_URL = process.env.NEXT_PUBLIC_URL || 'http://localhost:3000';

// In Bluesky OAuth, the CLIENT_ID must be the URL where the client metadata is hosted.
// For local development, it can be a loopback address or a specific URL if configured.
export const CLIENT_ID = process.env.NEXT_PUBLIC_OAUTH_CLIENT_ID || `${PUBLIC_URL}/client-metadata.json`;

export const REDIRECT_URI = `${PUBLIC_URL}/oauth/callback`;

export const SCOPE = 'atproto transition:generic';
