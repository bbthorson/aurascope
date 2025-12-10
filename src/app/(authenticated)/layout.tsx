'use client';

// import { usePathname } from 'next/navigation';
import Sidebar from '@/components/ui/sidebar';
import { BottomNav } from '@/components/ui/bottom-nav';
import { cn } from '@/lib/utils';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <BottomNav />
      <div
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
