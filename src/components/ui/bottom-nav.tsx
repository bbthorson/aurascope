'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Orbit, BookMarked, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { href: '/dashboard', icon: Orbit, label: 'Home' },
    { href: '/grimoire', icon: BookMarked, label: 'Grimoire' },
    { href: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-20 items-center justify-around border-t border-stone-200/50 bg-white/80 backdrop-blur-md md:hidden">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 p-2 transition-colors",
              isActive ? "text-stone-900" : "text-stone-400 hover:text-stone-600"
            )}
          >
            <div className={cn(
                "p-2 rounded-full transition-all",
                 isActive ? "bg-stone-100" : "bg-transparent"
            )}>
                <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
            </div>
            {/* <span className="text-[10px] font-medium">{item.label}</span> */}
          </Link>
        );
      })}
    </nav>
  );
}
