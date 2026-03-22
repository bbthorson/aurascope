import { NextRequest, NextResponse } from 'next/server';
import { Agent } from '@atproto/api';
import { ZODIAC_VECTORS, DEFAULT_VECTOR } from '@/lib/zodiac-vectors';
import { buildFeedSkeleton } from '@/lib/feed-builder';
import { readVibeVector } from '@/lib/lexicon-client';
import type { VibeVector } from '@/types';

const SERVICE_DID = 'did:web:aura.scope.cards';

/**
 * Extract the requesting user's DID from the Authorization header.
 * Bluesky sends a signed JWT; the DID is in the `iss` claim.
 */
function extractDid(request: NextRequest): string | null {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;

  try {
    const token = auth.slice(7);
    // Decode JWT payload without verification (the PDS already verified it)
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64url').toString()
    );
    return payload.iss || null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const feed = url.searchParams.get('feed');
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '30') || 30, 50);
  const cursor = url.searchParams.get('cursor') || undefined;

  if (!feed) {
    return NextResponse.json(
      { error: 'BadRequest', message: 'Missing feed parameter' },
      { status: 400 }
    );
  }

  // Parse feed ID from URI: at://did:web:aura.scope.cards/app.bsky.feed.generator/aries
  const feedId = feed.split('/').pop();
  if (!feedId) {
    return NextResponse.json(
      { error: 'BadRequest', message: 'Invalid feed URI' },
      { status: 400 }
    );
  }

  // Verify this is our feed
  if (!feed.includes(SERVICE_DID)) {
    return NextResponse.json(
      { error: 'NotFound', message: 'Unknown feed' },
      { status: 404 }
    );
  }

  let vibeVector: VibeVector;

  if (feedId === 'my-aura') {
    // Personal feed — look up user's VibeVector from their PDS
    const did = extractDid(request);
    if (did) {
      const publicAgent = new Agent({ service: 'https://public.api.bsky.app' });
      const pdsVibe = await readVibeVector(publicAgent, did);
      vibeVector = pdsVibe ?? DEFAULT_VECTOR;
    } else {
      vibeVector = DEFAULT_VECTOR;
    }
  } else if (ZODIAC_VECTORS[feedId]) {
    vibeVector = ZODIAC_VECTORS[feedId];
  } else {
    return NextResponse.json(
      { error: 'NotFound', message: `Unknown feed: ${feedId}` },
      { status: 404 }
    );
  }

  const skeleton = await buildFeedSkeleton(vibeVector, limit, cursor);
  return NextResponse.json(skeleton);
}
