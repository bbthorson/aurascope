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
  description: 'The Stars to Filter the Chaos.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={cn('font-body antialiased', lato.variable, cormorant.variable)}>
        <SessionProvider>
            {children}
        </SessionProvider>
        <Toaster />
      </body>
    </html>
  );
}
