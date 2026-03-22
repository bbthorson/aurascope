
'use client';

import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session-context';

export default function SettingsPage() {
  const router = useRouter();
  const { session } = useSession();

  return (
    <div>
      <header className="flex items-center gap-4">
        <h1 className="text-2xl font-serif italic">Settings</h1>
      </header>
      <main className="max-w-xl mx-auto">
        <div className="space-y-8">
          <div className="bg-card/80 backdrop-blur-2xl border border-border rounded-3xl p-8">
            <h2 className="text-xl font-serif mb-4">Account</h2>
            <p className="text-muted-foreground">Manage your account details and preferences.</p>

            {session && (
              <div className="mt-4 p-4 bg-white/5 rounded-xl">
                <p className="text-sm font-medium text-foreground">Authenticated as</p>
                <p className="text-sm text-muted-foreground">@{session.handle}</p>
              </div>
            )}

            <div className="mt-4">
              <Button onClick={() => router.push('/calibration')} variant="outline">Recalibrate your Aura</Button>
            </div>
          </div>
          <div className="bg-card/80 backdrop-blur-2xl border border-border rounded-3xl p-8">
            <h2 className="text-xl font-serif mb-4">Privacy</h2>
            <p className="text-muted-foreground">Control how your data is used and shared.</p>
          </div>
          <div className="bg-card/80 backdrop-blur-2xl border border-border rounded-3xl p-8">
            <h2 className="text-xl font-serif mb-4">Notifications</h2>
            <p className="text-muted-foreground">Adjust your notification settings.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
