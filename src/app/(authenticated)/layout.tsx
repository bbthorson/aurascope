'use client';

import Sidebar from '@/components/ui/sidebar';
import { BottomNav } from '@/components/ui/bottom-nav';
import { SkipToContent } from '@/components/ui/skip-to-content';
import { cn } from '@/lib/utils';
import { ErrorBoundary } from '@/components/ui/error-boundary';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
          "bg-background text-foreground"
        )}
      >
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </div>
    </>
  );
}
