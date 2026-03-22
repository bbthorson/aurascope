
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ManifestoPage() {
  return (
    <main className="min-h-screen w-full bg-background text-foreground font-sans">
      <div className="relative z-10 max-w-2xl mx-auto py-20 px-6 space-y-12">
        <Link href="/" className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </Link>

        <div className="space-y-4">
            <h1 className="text-5xl font-serif italic">The Manifesto</h1>
            <div className="h-px w-20 bg-accent/50"></div>
        </div>

        <div className="space-y-8 text-lg font-light leading-relaxed text-foreground/80">
            <p>
                The digital world is loud. It is a cacophony of algorithms fighting for your attention, guessing at who you are, and serving you a reflection of a person you may not even recognize. It is a world of noise.
            </p>
            <p>
                We believe in signal.
            </p>
            <p>
                Aurascopes is not another feed. It is a filter. It is an act of intentional friction in a world obsessed with seamlessness. We believe that to truly know yourself, you must first be willing to listen—not to the algorithm, but to the echo of your own choices.
            </p>
            <p className="font-serif italic text-2xl text-foreground">
                Your attention is sacred. Your energy is finite. The content you consume should be a ritual, not a reflex.
            </p>
            <p>
                We do not guess who you are. We ask you. We guide you through a calibration, a digital ritual that maps the unique resonance of your personality. The result is not a demographic profile to be sold, but a key—an Aurascope—to unlock a more intentional corner of the cosmos.
            </p>
            <p>
                This is not a social network. It is a sacred mirror.
            </p>
        </div>

         <div className="pt-12 text-center text-muted-foreground text-xs tracking-widest">
            AURASCOPES
        </div>
      </div>
    </main>
  );
}
