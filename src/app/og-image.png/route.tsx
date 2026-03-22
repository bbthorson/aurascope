import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0a0a0f 0%, #1a1025 50%, #0a0a0f 100%)',
          fontFamily: 'serif',
        }}
      >
        {/* Ambient glow */}
        <div
          style={{
            position: 'absolute',
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(196,164,74,0.15) 0%, transparent 70%)',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        />

        {/* Planet dots */}
        <div style={{ display: 'flex', gap: '24px', marginBottom: '40px' }}>
          {[
            { color: '#ef4444', label: 'Mars' },
            { color: '#f472b6', label: 'Venus' },
            { color: '#eab308', label: 'Mercury' },
            { color: '#7dd3fc', label: 'Moon' },
            { color: '#c4a44a', label: 'Saturn' },
          ].map((planet) => (
            <div
              key={planet.label}
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: planet.color,
                boxShadow: `0 0 20px ${planet.color}40`,
              }}
            />
          ))}
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: '80px',
            fontStyle: 'italic',
            color: '#f5f0e8',
            letterSpacing: '-0.02em',
            textShadow: '0 0 60px rgba(196,164,74,0.3)',
          }}
        >
          Aurascopes
        </div>

        {/* Tagline */}
        <div
          style={{
            fontSize: '24px',
            color: 'rgba(196,164,74,0.8)',
            letterSpacing: '0.25em',
            textTransform: 'uppercase' as const,
            marginTop: '16px',
          }}
        >
          The Stars to Filter the Chaos
        </div>

        {/* Separator */}
        <div
          style={{
            width: '60px',
            height: '1px',
            background: 'rgba(196,164,74,0.4)',
            marginTop: '32px',
            marginBottom: '32px',
          }}
        />

        {/* Subtitle */}
        <div
          style={{
            fontSize: '18px',
            color: 'rgba(245,240,232,0.5)',
            letterSpacing: '0.15em',
            textTransform: 'uppercase' as const,
          }}
        >
          A cosmic digest for your Bluesky feed
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
