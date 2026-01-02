import { NextResponse } from 'next/server';

export const GET = async () => {
  const publicUrl = process.env.NEXT_PUBLIC_URL || 'https://aura.scope.cards';

  return NextResponse.json({
    client_id: `${publicUrl}/client-metadata.json`,
    client_name: 'Aurascopes',
    client_uri: publicUrl,
    logo_uri: `${publicUrl}/icon-192x192.png`,
    tos_uri: `${publicUrl}/privacy`,
    policy_uri: `${publicUrl}/privacy`,
    redirect_uris: [`${publicUrl}/oauth/callback`],
    scope: 'atproto transition:generic',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
    application_type: 'web',
    dpop_bound_access_tokens: true,
  });
};
