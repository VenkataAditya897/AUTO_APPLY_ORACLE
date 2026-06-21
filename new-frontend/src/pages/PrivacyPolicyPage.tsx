import { useNavigate } from 'react-router-dom';
import { Send, ArrowLeft } from 'lucide-react';

export default function PrivacyPolicyPage() {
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
          <h1 className="text-4xl font-extrabold text-text-primary tracking-tight mb-4">Privacy Policy</h1>
          <p className="text-text-muted text-sm font-medium">Last updated: June 21, 2026</p>
        </div>

        <div className="space-y-10 text-text-secondary">

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">1. Who We Are</h2>
            <p className="leading-relaxed">
              AutoApply AI ("we", "us", or "our") is an AI-powered job application automation platform. We help job seekers automatically discover, process, and respond to job opportunities found in Telegram channels, using AI to generate personalized application emails and LinkedIn outreach messages.
            </p>
            <p className="leading-relaxed mt-3">
              For questions, contact us at: <a href="mailto:venkataaditya897@gmail.com" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">2. Information We Collect</h2>
            <h3 className="text-base font-bold text-text-primary mb-2">2.1 Account Information</h3>
            <p className="leading-relaxed">
              When you create an account, we collect your email address. Authentication is handled by Clerk, a secure third-party authentication provider. We do not store passwords directly.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.2 Profile & Resume Data</h3>
            <p className="leading-relaxed">
              To generate personalized job applications, we collect professional information you voluntarily provide: your name, skills, work experience, education, LinkedIn profile URL, GitHub URL, and uploaded resume. This data is stored securely in our database and used solely to personalize AI-generated content.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.3 GROQ API Key</h3>
            <p className="leading-relaxed">
              AutoApply AI uses a "bring your own key" model. You provide your personal GROQ API key, which is used to power AI generation features. <strong>Your API key is encrypted before storage using industry-standard encryption methods and is only decrypted in memory when needed to provide the service.</strong> It is never stored in plain text, never logged, and never exposed in API responses. It is cleared from memory immediately after use.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.4 Telegram Account Data</h3>
            <p className="leading-relaxed">
              If you connect your Telegram account, we store your Telegram phone number and session token to monitor job channels on your behalf. We only access messages from Telegram channels that you explicitly connect or subscribe to through the Service. Relevant job-related messages from those channels may be stored and processed in order to identify job opportunities, generate applications, and maintain your application history. We do not read your private messages or any channels you have not added.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.5 Google / Gmail Integration</h3>
            <p className="leading-relaxed">
              If you connect Gmail, we request only the permissions necessary to send emails on your behalf through your Gmail account, along with basic account information (your email address) to identify your connection. We store the OAuth credentials required to send these emails. We do not request, access, or read your inbox, contacts, or any other Gmail or Google Account data, and we do not use this data for advertising.
            </p>
            <p className="leading-relaxed mt-3">
              Our use and transfer of information received from Google APIs will adhere to the{' '}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-semibold underline"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.6 Job Application Data</h3>
            <p className="leading-relaxed">
              We store records of job opportunities found, AI-generated email subjects/bodies, and application statuses (sent, pending, failed). This data is used to display your application history in the dashboard.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.7 AI Processing of Your Data</h3>
            <p className="leading-relaxed">
              To generate personalized application content, portions of your profile information (such as your name, skills, experience, and education) along with the relevant job posting content may be transmitted to third-party AI providers (currently GROQ) using the API credentials you supply. This data is used solely to produce your application content and is not used by us to train any AI models.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">3. How We Use Your Information</h2>
            <ul className="space-y-2 list-disc pl-5 leading-relaxed">
              <li>To create and manage your AutoApply AI account</li>
              <li>To generate AI-powered job application emails and LinkedIn messages on your behalf</li>
              <li>To monitor Telegram job channels you have subscribed to</li>
              <li>To send job application emails via your connected Gmail account</li>
              <li>To display your application history and analytics</li>
              <li>To improve the reliability and performance of our service</li>
              <li>To contact you about important service updates (not marketing)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">4. Data Security</h2>
            <p className="leading-relaxed">
              We take data security seriously. Key measures include:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li><strong>GROQ API Key Encryption:</strong> Encrypted using industry-standard encryption methods before storage. Only decrypted in memory during AI generation and never persisted in decrypted form.</li>
              <li><strong>HTTPS-only:</strong> All data transmitted between your browser and our servers is encrypted in transit.</li>
              <li><strong>Authentication:</strong> Handled by Clerk with industry-standard JWT tokens.</li>
              <li><strong>Access control:</strong> Each user can only access their own data. Admin access requires explicit email verification.</li>
              <li><strong>No third-party data sharing:</strong> We do not sell or share your personal data with third parties for advertising purposes.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">5. Data Retention</h2>
            <p className="leading-relaxed">
              Your data is retained as long as your account remains active. You can request deletion of your account and all associated data by contacting us at <a href="mailto:venkataaditya897@gmail.com" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>. Upon deletion, we will remove your profile, API keys, application history, and integration tokens within 30 days. Upon request, you may also ask for a copy of the personal data associated with your account before it is deleted.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">6. Third-Party Services</h2>
            <p className="leading-relaxed">We use the following third-party services:</p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li><strong>Clerk</strong> — Authentication and user management</li>
              <li><strong>Supabase / PostgreSQL</strong> — Database hosting</li>
              <li><strong>GROQ</strong> — AI-powered content generation using your own API credentials</li>
              <li><strong>Google APIs</strong> — Gmail integration, used only to send emails on your behalf</li>
              <li><strong>Telegram (Telethon)</strong> — Job channel monitoring</li>
            </ul>
            <p className="mt-3 leading-relaxed">Each of these services has their own privacy policies. We recommend reviewing them if you have concerns.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">7. Your Rights</h2>
            <p className="leading-relaxed">You have the right to:</p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Access the personal data we hold about you</li>
              <li>Correct inaccurate data</li>
              <li>Request a copy (export) of your personal data</li>
              <li>Request deletion of your data</li>
              <li>Disconnect integrations (Gmail, Telegram) at any time from Settings</li>
              <li>Remove your GROQ API key at any time from Settings</li>
            </ul>
            <p className="mt-3 leading-relaxed">To exercise any of these rights, email us at <a href="mailto:venkataaditya897@gmail.com" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">8. Changes to This Policy</h2>
            <p className="leading-relaxed">
              We may update this Privacy Policy from time to time. When we do, we will update the "Last updated" date at the top of this page. Continued use of the service after changes constitutes acceptance of the updated policy.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">9. Contact Us</h2>
            <p className="leading-relaxed">
              If you have questions, concerns, or requests related to this Privacy Policy, please contact:<br />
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