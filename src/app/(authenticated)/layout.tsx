'use client';

// import { usePathname } from 'next/navigation';
import Sidebar from '@/components/ui/sidebar';
import { BottomNav } from '@/components/ui/bottom-nav';
import { SkipToContent } from '@/components/ui/skip-to-content';
import { cn } from '@/lib/utils';
import { useSession } from '@/lib/session-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, isLoading } = useSession();
  const router = useRouter();

  // Sentinel: Enforce authentication for all child routes
  useEffect(() => {
    if (!isLoading && !session) {
      router.replace('/login');
    }
  }, [isLoading, session, router]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#FDFBF7] text-center text-[#44403C]">
        <Sparkles className="w-12 h-12 text-[#44403C] animate-spin-slow" />
        <h2 className="text-2xl font-serif italic text-[#44403C]">Aligning with the cosmos...</h2>
      </div>
    );
  }

  // Prevent flash of protected content during redirect
  if (!session) {
    return null;
  }

  return (
    <>
      <SkipToContent />
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <BottomNav />
      <div
        id="main-content"
        className={cn(
          "min-h-screen w-full font-sans transition-colors duration-500",
          "p-4 md:p-8 md:pl-28 pb-24 md:pb-8",
          "bg-[#FDFBF7] text-[#44403C]"
        )}
      >
        {children}
      </div>
    </>
  );
}
