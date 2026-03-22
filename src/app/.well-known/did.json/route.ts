import { NextResponse } from 'next/server';

const SERVICE_DID = 'did:web:aura.scope.cards';

export async function GET() {
  return NextResponse.json({
    '@context': ['https://www.w3.org/ns/did/v1'],
    id: SERVICE_DID,
    service: [
      {
        id: '#bsky_fg',
        type: 'BskyFeedGenerator',
        serviceEndpoint: 'https://aura.scope.cards',
      },
    ],
  });
}
