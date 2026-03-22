import { NextResponse } from 'next/server';
import { ALL_FEED_IDS } from '@/lib/zodiac-vectors';

const SERVICE_DID = 'did:web:aura.scope.cards';

export async function GET() {
  return NextResponse.json({
    did: SERVICE_DID,
    feeds: ALL_FEED_IDS.map(id => ({
      uri: `at://${SERVICE_DID}/app.bsky.feed.generator/${id}`,
    })),
  });
}
