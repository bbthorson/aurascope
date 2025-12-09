import GrimoirePageClient from '@/components/grimoire/GrimoirePageClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Grimoire - Aurascopes',
  description: 'Your collection of cosmic energies.',
};

export default function GrimoirePage() {
  return <GrimoirePageClient />;
}
