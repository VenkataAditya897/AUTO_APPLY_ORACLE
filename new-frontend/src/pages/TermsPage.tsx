import { useNavigate } from 'react-router-dom';
import { Send, ArrowLeft } from 'lucide-react';

export default function TermsPage() {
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
            <span className="font-bold text-xl text-text-primary tracking-tight">AutoApply.ai</span>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm font-medium text-text-muted hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-12">
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Legal</p>
          <h1 className="text-4xl font-extrabold text-text-primary tracking-tight mb-4">Terms & Conditions</h1>
          <p className="text-text-muted text-sm font-medium">Last updated: June 21, 2026</p>
        </div>

        <div className="space-y-10 text-text-secondary">

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">1. Acceptance of Terms</h2>
            <p className="leading-relaxed">
              By creating an account or using AutoApply AI ("the Service"), you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the Service. These terms apply to all users of the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">2. Description of Service</h2>
            <p className="leading-relaxed">
              AutoApply AI is an AI-powered job application automation platform that monitors Telegram channels for job postings, generates personalized application emails and LinkedIn messages using AI, and sends those applications via your connected Gmail account. The AI generation features require you to provide your own GROQ API key (obtainable for free at console.groq.com).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">3. User Accounts</h2>
            <ul className="space-y-2 list-disc pl-5 leading-relaxed">
              <li>You must provide a valid email address to create an account.</li>
              <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
              <li>You must be at least 18 years of age to use the Service.</li>
              <li>You are responsible for all activity that occurs under your account.</li>
              <li>You must notify us immediately of any unauthorized use of your account.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">4. Your GROQ API Key</h2>
            <p className="leading-relaxed">
              The Service uses a "bring your own key" model. You are solely responsible for:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Obtaining and managing your GROQ API key from GROQ's official platform (console.groq.com)</li>
              <li>Ensuring your GROQ API key remains valid and within GROQ's usage limits</li>
              <li>Any costs or usage fees associated with your GROQ account (GROQ currently offers free tier usage)</li>
              <li>Complying with GROQ's own Terms of Service</li>
            </ul>
            <p className="mt-3 leading-relaxed">
              We encrypt your API key before storage using industry-standard methods and handle it with strict security measures as described in our Privacy Policy. However, you should treat your API key as sensitive credentials and not share it with others.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">5. Acceptable Use</h2>
            <p className="leading-relaxed">You agree to use AutoApply AI only for lawful purposes. You must NOT:</p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Use the Service to send spam, unsolicited messages, or harassing communications</li>
              <li>Misrepresent your identity, qualifications, or experience in generated applications</li>
              <li>Use the Service to apply for jobs you have no genuine interest in or qualifications for</li>
              <li>Attempt to circumvent, disable, or interfere with security features of the Service</li>
              <li>Use the Service for any fraudulent or deceptive purpose</li>
              <li>Violate the terms of service of Telegram, Google, GROQ, or any other platform integrated with the Service</li>
              <li>Reverse engineer, scrape, or attempt to extract the Service's source code</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">6. Integrations & Third-Party Services</h2>
            <p className="leading-relaxed">
              The Service integrates with third-party platforms including Telegram, Google (Gmail), and GROQ. By connecting these services, you:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Authorize AutoApply AI to act on your behalf within those platforms</li>
              <li>Acknowledge that you remain responsible for complying with those platforms' terms of service</li>
              <li>Understand that AutoApply AI is not affiliated with, endorsed by, or officially partnered with these platforms</li>
            </ul>
            <p className="mt-3 leading-relaxed">
              We may terminate integrations at any time if they become unavailable or violate platform policies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">7. AI-Generated Content & Automatic Sending</h2>
            <p className="leading-relaxed">
              AutoApply AI uses AI to generate application emails and LinkedIn messages on your behalf. You acknowledge and agree that:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Based on the settings you configure, AutoApply AI may automatically generate <strong>and send</strong> application emails on your behalf through your connected Gmail account, without requiring your review of each individual message before it is sent.</li>
              <li>You remain solely responsible for reviewing the accuracy, legality, and appropriateness of any applications, emails, or messages sent through your connected accounts, whether reviewed beforehand or sent automatically.</li>
              <li>AI-generated content may not always be perfectly tailored to every job posting.</li>
              <li>AutoApply AI acts only as an automation tool and does not guarantee any specific job application outcome, interview invitation, or hiring decision.</li>
              <li>You should not misrepresent AI-generated content as entirely your own writing to employers who prohibit AI-assisted applications.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">8. Limitation of Liability</h2>
            <p className="leading-relaxed">
              To the maximum extent permitted by applicable law, AutoApply AI and its operators shall not be liable for:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Any failed job applications or missed opportunities</li>
              <li>Errors in AI-generated content, including content sent automatically on your behalf</li>
              <li>Service interruptions or downtime</li>
              <li>Actions taken by third-party platforms (Telegram, Google, GROQ)</li>
              <li>Any indirect, incidental, or consequential damages arising from use of the Service</li>
            </ul>
            <p className="mt-3 leading-relaxed">
              The Service is provided "as is" and "as available," without warranties of any kind, express or implied, including any warranty of uninterrupted operation, error-free performance, or accuracy of AI-generated content.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">9. Service Availability & Modifications</h2>
            <p className="leading-relaxed">
              We reserve the right to modify, suspend, or discontinue the Service at any time with or without notice. We may update these Terms at any time. Continued use of the Service after changes constitutes acceptance of the updated Terms. We will update the "Last updated" date when Terms change.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">10. Account Termination</h2>
            <p className="leading-relaxed">
              We reserve the right to suspend or terminate accounts that violate these Terms. You may delete your account at any time by contacting us. Upon termination, your data will be deleted in accordance with our Privacy Policy.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">11. Governing Law</h2>
            <p className="leading-relaxed">
              These Terms shall be governed by and construed in accordance with the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in India.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">12. Contact</h2>
            <p className="leading-relaxed">
              For questions about these Terms, contact us at:<br />
              <a href="mailto:venkataaditya897@gmail.com" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-border py-8 mt-16">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-text-muted">© 2026 AutoApply.ai · All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button onClick={() => navigate('/privacy')} className="text-xs text-text-muted hover:text-primary transition-colors">Privacy Policy</button>
            <button onClick={() => navigate('/terms')} className="text-xs text-text-muted hover:text-primary transition-colors">Terms & Conditions</button>
          </div>
        </div>
      </footer>
    </div>
  );
}