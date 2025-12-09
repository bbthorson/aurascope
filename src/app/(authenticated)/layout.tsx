'use client';

import { usePathname } from 'next/navigation';
import Sidebar from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isGrimoire = pathname?.includes('/grimoire');

  return (
    <>
      <Sidebar />
      <div
        className={cn(
          "pl-28 min-h-screen w-full font-sans transition-colors duration-500",
          isGrimoire ? "bg-[#050505] text-stone-200" : "bg-[#FDFBF7] text-[#44403C]"
        )}
      >
        {children}
      </div>
    </>
  );
}
