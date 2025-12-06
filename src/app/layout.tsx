import type { Metadata } from 'next';
import { Inter, Literata } from 'next/font/google';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { cn } from '@/lib/utils';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const literata = Literata({ subsets: ['latin'], variable: '--font-literata', axes: ['opsz'] });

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
    <html lang="en" className="dark">
      <body className={cn('font-body antialiased', inter.variable, literata.variable)}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
