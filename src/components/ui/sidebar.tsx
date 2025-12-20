'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookMarked, Settings, LogOut, Orbit, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSession } from '@/lib/session-context';
import { useRouter } from 'next/navigation';

const Sidebar = () => {
    const pathname = usePathname();
    const { logout } = useSession();
    const router = useRouter();

    const handleLogout = () => {
        logout();
        router.push('/');
    }

    const navItems = [
        { href: '/horoscope', icon: <Sparkles size={24} />, label: 'Horoscope' },
        { href: '/dashboard', icon: <Orbit size={24} />, label: 'Dashboard' },
        { href: '/grimoire', icon: <BookMarked size={24} />, label: 'Grimoire' },
        { href: '/settings', icon: <Settings size={24} />, label: 'Settings' },
    ];

    return (
        <aside className="fixed inset-y-0 left-0 z-20 flex h-full w-20 flex-col items-center justify-between border-r border-stone-200 bg-white/50 py-8 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-8">
                <Link href="/dashboard">
                    <div className="text-2xl font-bold italic text-stone-800">A.</div>
                </Link>
                <nav className="flex flex-col items-center gap-6">
                    <TooltipProvider>
                        {navItems.map((item) => (
                            <Tooltip key={item.label}>
                                <TooltipTrigger asChild>
                                    <Button asChild variant="ghost" size="icon" className={`rounded-full ${pathname === item.href ? 'bg-stone-800 text-white' : 'text-stone-500 hover:bg-stone-200'}`}>
                                        <Link href={item.href} aria-label={item.label}>
                                            {item.icon}
                                        </Link>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                    <p>{item.label}</p>
                                </TooltipContent>
                            </Tooltip>
                        ))}
                    </TooltipProvider>
                </nav>
            </div>
            <div className="flex flex-col items-center gap-6">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button onClick={handleLogout} variant="ghost" size="icon" className="rounded-full text-stone-500 hover:bg-stone-200" aria-label="Logout">
                                <LogOut size={24} />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                            <p>Logout</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
        </aside>
    );
}

export default Sidebar;