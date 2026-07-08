import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';

export default function DeleteAccountPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg font-sans">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-border py-4 shadow-sm">
        <div className="max-w-4xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-sm">
              <Send className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl text-text-primary tracking-tight">AutoApply AI</span>
          </div>
          <div className="w-16"></div> {/* Spacer for balance */}
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-12">
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Account</p>
          <h1 className="text-4xl font-extrabold text-text-primary tracking-tight mb-4">Delete Your AutoApply AI Account</h1>
          <p className="text-text-muted text-sm font-medium">Request permanent deletion of your AutoApply AI account and all associated data.</p>
        </div>

        <div className="space-y-10 text-text-secondary">
          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">Delete your account</h2>
            <p className="leading-relaxed">
              Users may permanently delete their AutoApply AI account at any time.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">Preferred method</h3>
            <ol className="space-y-2 list-decimal pl-5 leading-relaxed">
              <li>Sign in to AutoApply AI.</li>
              <li>Open Settings.</li>
              <li>Select Delete Account.</li>
              <li>Confirm the deletion request.</li>
            </ol>
            <p className="leading-relaxed mt-4">
              If the in-app option is unavailable, users may request deletion by emailing:
            </p>
            <p className="leading-relaxed mt-2">
              <a href="mailto:venkataaditya897@gmail.com" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">What data is deleted</h2>
            <p className="leading-relaxed">
              When an account is deleted, we permanently remove:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Account profile</li>
              <li>Resume and profile information</li>
              <li>Skills</li>
              <li>Education</li>
              <li>Work experience</li>
              <li>Job preferences</li>
              <li>Application history</li>
              <li>Connected Gmail tokens</li>
              <li>Telegram connection data</li>
              <li>GROQ API key</li>
              <li>Any other user-associated application data</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">Data retention</h2>
            <p className="leading-relaxed">
              After account deletion, all user data is permanently removed from our systems.
            </p>
            <p className="leading-relaxed mt-3">
              Temporary server logs used for security, fraud prevention, and system reliability may be retained for up to 30 days, after which they are automatically deleted.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">Privacy Policy</h2>
            <p className="leading-relaxed mb-4">
              For more information about how AutoApply AI handles your data, please read our Privacy Policy.
            </p>
            <a 
              href="/privacy" 
              className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors"
            >
              Privacy Policy
            </a>
          </section>
        </div>
      </main>

      <footer className="border-t border-border py-8 mt-16">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-text-muted">© 2026 AutoApply AI · All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="/privacy" className="text-xs text-text-muted hover:text-primary transition-colors">Privacy Policy</a>
            <a href="/terms" className="text-xs text-text-muted hover:text-primary transition-colors">Terms & Conditions</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
