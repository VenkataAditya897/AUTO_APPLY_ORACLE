import { useNavigate } from 'react-router-dom';
import { Send, ArrowLeft, Zap, ShieldCheck, Key, Users, Mail, Linkedin } from 'lucide-react';
import { motion } from 'motion/react';

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg font-sans">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-border py-4 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 flex items-center justify-between">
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

      <main className="max-w-5xl mx-auto px-6 py-16">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-3xl mx-auto mb-20"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-bold uppercase tracking-wider mb-6">
            <Send className="w-3.5 h-3.5" /> About AutoApply AI
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-text-primary tracking-tight leading-tight mb-6">
            Built for job seekers who are tired of copy-pasting applications
          </h1>
          <p className="text-text-muted text-lg leading-relaxed font-medium">
            AutoApply AI was born from a simple frustration: finding jobs on Telegram channels but spending hours manually writing and sending application emails. We built a platform that does all of it automatically — so you can focus on interviews, not inbox management.
          </p>
        </motion.div>

        {/* What we do */}
        <div className="grid md:grid-cols-2 gap-8 mb-20">
          {[
            {
              icon: Zap,
              title: "Automatic job discovery",
              description: "We monitor Telegram job channels 24/7, automatically detecting and extracting job opportunities so nothing slips through the cracks.",
              color: "bg-primary/10 text-primary"
            },
            {
              icon: Mail,
              title: "AI-written applications",
              description: "For every job, we use AI (powered by your free GROQ key) to write a professional, personalized email that matches your profile and the job description.",
              color: "bg-indigo-100 text-indigo-600"
            },
            {
              icon: Key,
              title: "Your key, your AI",
              description: "Unlike other platforms, we don't charge for AI usage. You bring your own free GROQ API key — we just use it to generate content on your behalf.",
              color: "bg-amber-100 text-amber-600"
            },
            {
              icon: ShieldCheck,
              title: "Security-first design",
              description: "Your API key is encrypted with AES-256 before storage. We follow strict security practices — no plaintext keys, no data sharing, no tracking.",
              color: "bg-success/10 text-success"
            }
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="card p-6 bg-white border border-border shadow-sm hover:shadow-md transition-shadow"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${item.color}`}>
                <item.icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-text-primary mb-2">{item.title}</h3>
              <p className="text-sm text-text-muted leading-relaxed font-medium">{item.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Values */}
        <div className="bg-gradient-to-br from-primary/5 to-indigo-50 rounded-3xl border border-primary/10 p-10 mb-20">
          <h2 className="text-2xl font-bold text-text-primary mb-2">Our principles</h2>
          <p className="text-text-muted font-medium mb-8">We built AutoApply AI around a few core beliefs.</p>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { title: "Free for everyone", body: "The platform is completely free. No subscriptions, no paywalls. You only need a free GROQ API key to unlock AI features." },
              { title: "Your data is yours", body: "We never sell your data. Your profile, resume, and API key belong to you. Disconnect and delete any time." },
              { title: "Honest AI", body: "AI generation is a tool, not a magic trick. We help you apply faster — the rest is still up to you and your skills." }
            ].map((item, i) => (
              <div key={i} className="space-y-2">
                <h4 className="text-sm font-bold text-primary uppercase tracking-wider">{item.title}</h4>
                <p className="text-sm text-text-secondary leading-relaxed font-medium">{item.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-text-primary mb-4">Get in touch</h2>
          <p className="text-text-muted font-medium mb-8">
            Have a question, feedback, or want to report an issue? We'd love to hear from you.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="mailto:venkataaditya897@gmail.com"
              className="btn-primary flex items-center gap-2 px-6 h-12"
            >
              <Mail className="w-4 h-4" />
              venkataaditya897@gmail.com
            </a>
            <a
              href="https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary flex items-center gap-2 px-6 h-12"
            >
              <Linkedin className="w-4 h-4" />
              LinkedIn
            </a>
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-8 mt-16">
        <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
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
