import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';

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
          <div className="w-16"></div> {/* Spacer for balance if needed, or just nothing */}
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-12">
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">Legal</p>
          <h1 className="text-4xl font-extrabold text-text-primary tracking-tight mb-4">Privacy Policy</h1>
          <p className="text-text-muted text-sm font-medium">Last updated: June 7, 2026</p>
        </div>

        <div className="space-y-10 text-text-secondary">

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">1. Who We Are</h2>
            <p className="leading-relaxed">
              AutoApply.ai ("we", "us", or "our") is an AI-powered job application automation platform. We help job seekers discover and respond to job opportunities posted in Telegram channels they explicitly follow, using AI to generate personalized application emails and LinkedIn outreach messages sent through their own connected Gmail account.
            </p>
            <p className="leading-relaxed mt-3">
              For questions, contact us at: <a href="https://mail.google.com/mail/?view=cm&fs=1&to=venkataaditya897@gmail.com" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">2. Information We Collect</h2>
            <h3 className="text-base font-bold text-text-primary mb-2">2.1 Account Information</h3>
            <p className="leading-relaxed">
              When you create an account, we collect your email address. Authentication is handled by Clerk, a secure third-party provider. We do not store passwords directly.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.2 Profile & Resume Data</h3>
            <p className="leading-relaxed">
              To generate personalized job applications, we collect professional information you voluntarily provide: your name, skills, work experience, education, LinkedIn profile URL, GitHub URL, and uploaded resume. This data is stored securely in our database and used solely to personalize AI-generated content.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.3 GROQ API Key</h3>
            <p className="leading-relaxed">
              AutoApply.ai uses a "bring your own key" model. You provide your personal GROQ API key, which powers AI generation features. Your API key is stored securely and handled with strict access controls. It is used solely to facilitate AI content generation and is not shared with any third party beyond GROQ's own infrastructure.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.4 Telegram Account Data</h3>
            <p className="leading-relaxed">
              If you connect your Telegram account, we store your phone number and a session token (via Telethon) to monitor job-related channels on your behalf. We only access messages from Telegram channels you explicitly add to AutoApply.ai. We do not intentionally access your private chats, personal conversations, or direct messages.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.5 Google / Gmail Integration</h3>
            <p className="leading-relaxed">
              If you connect Gmail, we store an OAuth token to send application emails on your behalf. Gmail access is used solely for sending job application emails and related outreach — we do not read your inbox or use your email data for advertising or any other purpose.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.6 AI Processing Data</h3>
            <p className="leading-relaxed">
              To generate application content, your profile data, resume details, job descriptions, and relevant context may be sent to GROQ's language models via your own GROQ API key. This data is transmitted solely for the purpose of generating application emails and LinkedIn outreach messages. We do not use this data for model training or any purpose beyond generation.
            </p>
            <h3 className="text-base font-bold text-text-primary mt-4 mb-2">2.7 Job Application Data</h3>
            <p className="leading-relaxed">
              We store records of job opportunities found, AI-generated email content, and application statuses (sent, pending, failed). This data is used to display your application history and analytics in the dashboard.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">3. How We Use Your Information</h2>
            <ul className="space-y-2 list-disc pl-5 leading-relaxed">
              <li>To create and manage your AutoApply.ai account</li>
              <li>To generate AI-powered job application emails and LinkedIn outreach messages on your behalf</li>
              <li>To monitor Telegram job channels you have explicitly added to the platform</li>
              <li>To send job application emails through your connected Gmail account</li>
              <li>To display your application history and analytics in the dashboard</li>
              <li>To improve the reliability and performance of our service</li>
              <li>To contact you about important service updates (not marketing)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">4. Data Security</h2>
            <p className="leading-relaxed">
              We take the security of your data seriously and implement appropriate technical and organizational measures to protect it. These include:
            </p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li><strong>Secure Credential Storage:</strong> Sensitive credentials such as API keys and OAuth tokens are stored securely and are not accessible in plain text.</li>
              <li><strong>Data in Transit:</strong> All communication between your browser and our servers is transmitted over HTTPS.</li>
              <li><strong>Authentication:</strong> User authentication is managed by Clerk, a trusted third-party provider. We do not store passwords.</li>
              <li><strong>Access Controls:</strong> Each user account can only access its own data. Access is restricted to authorized systems and personnel.</li>
              <li><strong>No data selling:</strong> We do not sell or share your personal data with third parties for advertising or marketing purposes.</li>
            </ul>
            <p className="mt-3 leading-relaxed">
              While we take reasonable steps to protect your information, no method of transmission or storage over the internet is completely secure. We encourage you to keep your credentials confidential and contact us immediately if you believe your account has been compromised.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">5. Data Retention</h2>
            <p className="leading-relaxed">
              Your data is retained for as long as your account remains active. You can request deletion of your account and all associated data by contacting us at <a href="https://mail.google.com/mail/?view=cm&fs=1&to=venkataaditya897@gmail.com" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>. Upon deletion, we will remove your profile, encrypted API keys, application history, and integration tokens within 30 days.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">6. Third-Party Services</h2>
            <p className="leading-relaxed">To provide our service, we work with a number of trusted third-party providers for purposes including authentication, data storage, AI inference, and communication. These providers are contractually obligated to handle your data securely and only for the purposes we specify.</p>
            <p className="mt-3 leading-relaxed">The categories of third-party services we use include:</p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li><strong>Authentication providers</strong> — to securely manage user sign-in and identity</li>
              <li><strong>Cloud infrastructure and database providers</strong> — to store and manage your account and application data</li>
              <li><strong>AI model providers</strong> — to generate application content using your own API credentials</li>
              <li><strong>Communication platform integrations</strong> — to connect with Gmail and Telegram on your behalf, as authorized by you</li>
            </ul>
            <p className="mt-3 leading-relaxed">Each provider operates under their own privacy policy. We encourage you to review those policies if you have concerns about how your data is handled downstream.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-text-primary mb-3">7. Your Rights</h2>
            <p className="leading-relaxed">You have the right to:</p>
            <ul className="space-y-2 list-disc pl-5 mt-3 leading-relaxed">
              <li>Access the personal data we hold about you</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Disconnect integrations (Gmail, Telegram) at any time from Settings</li>
              <li>Remove your GROQ API key at any time from Settings</li>
            </ul>
            <p className="mt-3 leading-relaxed">To exercise any of these rights, email us at <a href="https://mail.google.com/mail/?view=cm&fs=1&to=venkataaditya897@gmail.com" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>.</p>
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
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=venkataaditya897@gmail.com" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold underline">venkataaditya897@gmail.com</a>
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-border py-8 mt-16">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-text-muted">© 2026 AutoApply.ai · All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-xs text-text-muted hover:text-primary transition-colors">Privacy Policy</a>
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-xs text-text-muted hover:text-primary transition-colors">Terms & Conditions</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
