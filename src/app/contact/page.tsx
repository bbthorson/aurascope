
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ContactPage() {
  return (
    <main className="min-h-screen w-full bg-[#FDFBF7] text-[#44403C] font-sans">
      <div className="relative z-10 max-w-2xl mx-auto py-20 px-6 space-y-12">
        <Link href="/" className="group flex items-center gap-2 text-sm text-stone-500 hover:text-stone-800 transition-colors">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </Link>

        <div className="space-y-4">
            <h1 className="text-5xl font-serif italic">Contact</h1>
            <div className="h-px w-20 bg-[#D6C0A6]"></div>
        </div>

        <div className="space-y-8 text-lg font-light leading-relaxed text-stone-700">
            <p>
                For inquiries, support, or to share your cosmic experiences, you can reach the guardians of the ether at:
            </p>
            <p className="font-serif italic text-xl text-stone-800">
                contact@aura.scope.cards
            </p>
            <p>
                We read every message, but please allow for a bend in spacetime for our response.
            </p>
        </div>

         <div className="pt-12 text-center text-stone-400 text-xs tracking-widest">
            AURASCOPES
        </div>
      </div>
    </main>
  );
}
