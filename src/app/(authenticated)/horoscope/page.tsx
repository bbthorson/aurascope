
import HoroscopePageClient from '@/components/horoscope/HoroscopePageClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Daily Horoscope - Aurascopes',
  description: 'Your daily cosmic guidance.',
};

export default function HoroscopePage() {
  return <HoroscopePageClient />;
}
