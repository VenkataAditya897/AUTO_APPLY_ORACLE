import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';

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
            <span className="font-bold text-xl text-text-primary tracking-tight">AutoApply AI</span>
          </div>
          <div className="w-16"></div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-12">
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Legal</p>
          <h1 className="text-4xl font-extrabold text-text-primary tracking-tight mb-4">Terms & Conditions</h1>
          <p className="text-text-muted text-sm font-medium">Last updated: June 7, 2026</p>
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
              AutoApply AI is an AI-powered job application automation platform. It monitors Telegram channels you explicitly authorize, generates personalized application emails and LinkedIn outreach messages using AI, and sends those applications via your connected Gmail account. AI generation features require you to provide your own GROQ API key (obtainable at console.groq.com). AutoApply AI is an automation tool only — it does not guarantee employment outcomes or interview invitations.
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
              Your API key is stored securely and handled in accordance with our Privacy Policy. You should treat your API key as sensitive credentials and not share it with others.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">5. Acceptable Use</h2>
            <p className="leading-relaxed">You agree to use AutoApply AI only for lawful and genuine job-seeking purposes. You must NOT:</p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Use the Service to send spam, unsolicited bulk messages, or harassing communications to employers or recruiters</li>
              <li>Submit fraudulent job applications or misrepresent your identity, qualifications, or experience</li>
              <li>Impersonate another person or entity in any application or outreach message</li>
              <li>Use the Service for any deceptive, abusive, or unlawful purpose</li>
              <li>Attempt to circumvent, disable, or interfere with any security or access control features of the Service</li>
              <li>Misuse or abuse connected third-party services including Gmail, Telegram, or GROQ in ways that violate their respective terms of service</li>
              <li>Reverse engineer, scrape, or attempt to extract the Service's source code or proprietary systems</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">6. Integrations & Third-Party Services</h2>
            <p className="leading-relaxed">
              The Service integrates with third-party platforms including Telegram, Google (Gmail), and GROQ. By connecting these services, you:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li><strong>Telegram:</strong> You explicitly authorize AutoApply AI to access and monitor only the Telegram channels you add. You remain responsible for complying with Telegram's Terms of Service. AutoApply AI uses Telethon to access these channels programmatically.</li>
              <li><strong>Gmail:</strong> You authorize AutoApply AI to send job application emails through your connected Gmail account on your behalf. You remain responsible for all emails sent from your account, including their content and recipients. Gmail access is used solely for outbound sending.</li>
              <li><strong>GROQ:</strong> You authorize use of your provided GROQ API key to generate application content. You must comply with GROQ's Terms of Service and are responsible for any usage on your key.</li>
            </ul>
            <p className="mt-3 leading-relaxed">
              AutoApply AI is not affiliated with, endorsed by, or officially partnered with Telegram, Google, or GROQ. We may modify or terminate integrations at any time if they become unavailable or incompatible with platform policies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">7. AI-Generated Content</h2>
            <p className="leading-relaxed">
              AutoApply AI uses AI (via GROQ models) to generate application emails and outreach messages on your behalf. You acknowledge that:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>AI-generated content may contain inaccuracies, errors, or content that is not perfectly suited to a specific job posting</li>
              <li>You are responsible for reviewing AI-generated content before it is sent, where review options are available</li>
              <li>You are responsible for the accuracy of information in your profile and resume, which forms the basis of generated content</li>
              <li>AutoApply AI does not guarantee any specific job application outcome, interview invitation, job offer, or employment result</li>
              <li>Hiring decisions are made exclusively by employers and are outside the control of AutoApply AI</li>
              <li>You should use your own judgment about whether AI-generated content appropriately represents you before it is sent</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">8. Limitation of Liability</h2>
            <p className="leading-relaxed">
              To the maximum extent permitted by applicable law, AutoApply AI and its operators shall not be liable for:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Any failed job applications, missed opportunities, or employment outcomes</li>
              <li>Hiring decisions made by employers or third parties</li>
              <li>Inaccuracies or errors in AI-generated content</li>
              <li>Service interruptions, downtime, or data loss</li>
              <li>Actions, outages, or policy changes by third-party platforms (Telegram, Google, GROQ, Clerk, etc.)</li>
              <li>Any indirect, incidental, special, or consequential damages arising from your use of the Service</li>
            </ul>
            <p className="mt-3 leading-relaxed">
              AutoApply AI is an automation platform only. It facilitates the job application process but has no control over how employers respond to applications. The Service is provided "as is" and "as available" without warranties of any kind, express or implied.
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
              We reserve the right to suspend or terminate accounts that violate these Terms. 
            </p>
            <p className="leading-relaxed mt-3">
              You may voluntarily delete your account and all associated data at any time by navigating to the <strong>Danger Zone</strong> section within your Account Settings. Account deletion is permanent and irreversible. Upon termination, your data will be securely destroyed in accordance with our Privacy Policy.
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
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=venkataaditya897@gmail.com" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-border py-8 mt-16">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-text-muted">© 2026 AutoApply AI · All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-xs text-text-muted hover:text-primary transition-colors">Privacy Policy</a>
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-xs text-text-muted hover:text-primary transition-colors">Terms & Conditions</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

