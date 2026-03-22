import type { Metadata } from 'next';
import { Lato, Cormorant_Garamond } from 'next/font/google';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { cn } from '@/lib/utils';
import { SessionProvider } from '@/lib/session-context';

const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  variable: '--font-lato',
});
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
});

export const metadata: Metadata = {
  title: 'Aurascopes',
  description: 'The Stars to Filter the Chaos. A cosmic digest for your Bluesky feed.',
  manifest: '/manifest.json',
  metadataBase: new URL('https://aura.scope.cards'),
  openGraph: {
    title: 'Aurascopes',
    description: 'The Stars to Filter the Chaos. A cosmic digest for your Bluesky feed.',
    siteName: 'Aurascopes',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Aurascopes — The Stars to Filter the Chaos' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aurascopes',
    description: 'The Stars to Filter the Chaos. A cosmic digest for your Bluesky feed.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
        <head>
            <meta name="application-name" content="Aurascopes" />
            <meta name="apple-mobile-web-app-capable" content="yes" />
            <meta name="apple-mobile-web-app-status-bar-style" content="default" />
            <meta name="apple-mobile-web-app-title" content="Aurascopes" />
            <meta name="format-detection" content="telephone=no" />
            <meta name="mobile-web-app-capable" content="yes" />
            <meta name="msapplication-config" content="/icons/browserconfig.xml" />
            <meta name="msapplication-TileColor" content="#050505" />
            <meta name="msapplication-tap-highlight" content="no" />
            <meta name="theme-color" content="#050505" />
        </head>
      <body className={cn('font-body antialiased', lato.variable, cormorant.variable)}>
        <SessionProvider>
            {children}
        </SessionProvider>
        <Toaster />
      </body>
    </html>
  );
}
