
'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#44403C] font-sans">
      <header className="p-8 flex items-center gap-4">
        <button onClick={() => router.back()} className="p-2 rounded-full hover:bg-black/5">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-serif italic">Settings</h1>
      </header>
      <main className="p-8 max-w-xl mx-auto">
        <div className="space-y-8">
          <div className="bg-white/30 backdrop-blur-2xl border border-white/40 rounded-3xl p-8">
            <h2 className="text-xl font-serif mb-4">Account</h2>
            <p className="text-stone-500">Manage your account details and preferences.</p>
          </div>
          <div className="bg-white/30 backdrop-blur-2xl border border-white/40 rounded-3xl p-8">
            <h2 className="text-xl font-serif mb-4">Privacy</h2>
            <p className="text-stone-500">Control how your data is used and shared.</p>
          </div>
          <div className="bg-white/30 backdrop-blur-2xl border border-white/40 rounded-3xl p-8">
            <h2 className="text-xl font-serif mb-4">Notifications</h2>
            <p className="text-stone-500">Adjust your notification settings.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
