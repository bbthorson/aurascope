
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <main className="min-h-screen w-full bg-background text-foreground font-sans">
      <div className="relative z-10 max-w-2xl mx-auto py-20 px-6 space-y-12">
        <Link href="/" className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </Link>

        <div className="space-y-4">
            <h1 className="text-5xl font-serif italic">Privacy Policy</h1>
            <p className="text-muted-foreground">Last updated: December 06, 2025</p>
        </div>

        <div className="space-y-6 text-base font-light leading-relaxed text-foreground/80 prose prose-invert">
            <p>
                Aurascopes (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application.
            </p>

            <h2 className="text-2xl font-serif text-foreground">1. Information We Collect</h2>
            <p>
                The information we collect is solely for the purpose of generating your personalized &quot;Aurascope&quot; and curating content. This includes:
            </p>
            <ul>
                <li><strong>Calibration Data:</strong> Your birth date, time, and the answers you provide during the onboarding ritual. This data is used to generate your unique vibe vector and is not stored long-term in a personally identifiable way.</li>
                <li><strong>Usage Data:</strong> We may collect anonymous data about your interactions with the service to improve the experience.</li>
            </ul>

            <h2 className="text-2xl font-serif text-foreground">2. Use of Your Information</h2>
            <p>
                The data you provide is the key to your experience. We use it to:
            </p>
            <ul>
                <li>Generate your elemental archetype and vibe vector.</li>
                <li>Match you with content from the BlueSky network that resonates with your profile.</li>
                <li>Improve the esoteric algorithms that power the reading experience.</li>
            </ul>
            <p>
                <strong>We will never sell your personal data.</strong> Your Aurascope is yours alone. It is a sacred mirror, not a commodity.
            </p>

            <h2 className="text-2xl font-serif text-foreground">3. Data Security</h2>
            <p>
                We implement a variety of security measures to maintain the safety of your personal information. Your data is your story, and we treat it with the confidentiality it deserves.
            </p>

            <h2 className="text-2xl font-serif text-foreground">4. Contact Us</h2>
            <p>
                If you have any questions or concerns about this Privacy Policy, please contact us at contact@aura.scope.cards.
            </p>
        </div>

         <div className="pt-12 text-center text-muted-foreground text-xs tracking-widest">
            AURASCOPES
        </div>
      </div>
    </main>
  );
}
