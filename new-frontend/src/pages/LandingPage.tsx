import { useNavigate } from 'react-router-dom';
import {
  Send,
  CheckCircle2,
  Zap,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  Menu,
  X,
  Key,
  Mail,
  Linkedin,
  UserCircle,
  Bot,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export default function LandingPage() {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const steps = [
    {
      step: "1",
      icon: Send,
      title: "Connect Telegram",
      description: "Link your Telegram account to monitor job channels 24/7, or simply send specific job posts directly into AutoApply to track everything in one place.",
      color: "from-blue-500 to-indigo-600",
      bg: "bg-blue-50 text-blue-600"
    },
    {
      step: "2",
      icon: UserCircle,
      title: "Add your profile & resume",
      description: "Fill in your skills, work experience, and upload your resume once. AutoApply uses this to personalize every application it sends.",
      color: "from-violet-500 to-purple-600",
      bg: "bg-violet-50 text-violet-600"
    },
    {
      step: "3",
      icon: Key,
      title: "Add your free GROQ API key",
      description: "Get a free AI key from GROQ (takes 60 seconds). This powers the email and message generation — no monthly subscription from us.",
      color: "from-amber-500 to-orange-500",
      bg: "bg-amber-50 text-amber-600"
    },
    {
      step: "4",
      icon: Bot,
      title: "AutoApply does the rest",
      description: "AutoApply finds top jobs daily, imports your forwarded posts, generates personalized emails, sends them automatically from Gmail, and tracks every application.",
      color: "from-emerald-500 to-teal-600",
      bg: "bg-emerald-50 text-emerald-600"
    },
  ];

  const features = [
    {
      title: "Daily Job Discovery",
      description: "Discovers high-quality jobs every day from across the web tailored to your skills.",
      icon: Zap,
      color: "bg-primary/10 text-primary"
    },
    {
      title: "Telegram Import",
      description: "Forward job posts directly from Telegram into your dashboard to apply instantly.",
      icon: Send,
      color: "bg-blue-100 text-blue-600"
    },
    {
      title: "Application Tracking",
      description: "Tracks every single application in one unified dashboard with real-time status updates.",
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-600"
    },
    {
      title: "AI-Powered Emails",
      description: "Generates highly personalized application emails using your saved profile and resume.",
      icon: MessageSquare,
      color: "bg-success/10 text-success"
    },
    {
      title: "Gmail Automation",
      description: "Sends applications automatically from your own Gmail account so replies come to your inbox.",
      icon: Mail,
      color: "bg-indigo-100 text-indigo-600"
    },
    {
      title: "Browser Extension",
      description: "Autofills repetitive application forms and text fields across job sites using your profile.",
      icon: Bot,
      color: "bg-purple-100 text-purple-600"
    },
    {
      title: "LinkedIn Outreach",
      description: "Generates personalized LinkedIn connection and outreach messages in one click.",
      icon: Linkedin,
      color: "bg-sky-100 text-sky-600"
    },
    {
      title: "Secure Authentication",
      description: "Secured by Clerk and Google OAuth with completely encrypted API key storage.",
      icon: ShieldCheck,
      color: "bg-slate-100 text-slate-600"
    },
    {
      title: "Your Key, Your AI",
      description: "Uses your own free GROQ API key for AI — no subscription fees from us, ever.",
      icon: Key,
      color: "bg-amber-100 text-amber-600"
    },
  ];

  return (
    <div className="min-h-screen bg-bg">
      {/* Navbar */}
      <nav className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled ? "bg-white/95 backdrop-blur-md border-b border-border py-4 shadow-sm" : "bg-transparent py-6"
      )}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-sm">
              <Send className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl text-text-primary tracking-tight">AutoApply AI</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <a href="#how-it-works" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">How it works</a>
            <a href="#features" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Features</a>
            <a href="/about" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">About</a>
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Privacy Policy</a>
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Terms</a>
            <div className="w-px h-4 bg-border mx-2" />
            <button onClick={() => navigate('/login')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Login</button>
            <button onClick={() => navigate('/register')} className="btn-primary">Get Started Free</button>
          </div>

          <button className="md:hidden text-text-primary" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-border shadow-lg py-4 px-6 space-y-4">
            <a href="#how-it-works" className="block text-sm font-medium text-text-secondary" onClick={() => setIsMenuOpen(false)}>How it works</a>
            <a href="#features" className="block text-sm font-medium text-text-secondary" onClick={() => setIsMenuOpen(false)}>Features</a>
            <a href="/about" target="_blank" rel="noopener noreferrer" className="block text-sm font-medium text-text-secondary" onClick={() => setIsMenuOpen(false)}>About</a>
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="block text-sm font-medium text-text-secondary" onClick={() => setIsMenuOpen(false)}>Privacy Policy</a>
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="block text-sm font-medium text-text-secondary" onClick={() => setIsMenuOpen(false)}>Terms</a>
            <div className="flex gap-3 pt-2">
              <button onClick={() => navigate('/login')} className="btn-secondary flex-1 h-10 text-sm">Login</button>
              <button onClick={() => navigate('/register')} className="btn-primary flex-1 h-10 text-sm">Get Started</button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-32 pb-20 overflow-hidden bg-gradient-to-b from-blue-50/50 via-white to-indigo-50/30">
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:24px_24px] opacity-60" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-full max-w-[800px] h-[400px] bg-primary/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col items-center relative z-10 w-full">
          <div className="text-center flex flex-col items-center w-full">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-success/20 bg-success/5 text-success text-xs font-bold mb-8 uppercase tracking-wider"
            >
              <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span>Free for everyone — no subscription</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-extrabold text-text-primary tracking-tight leading-[1.1] mb-6 max-w-4xl px-2 sm:px-0"
            >
              Apply to Jobs<br />
              <span className="gradient-text">Automatically</span> with AI
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-base sm:text-lg md:text-xl text-text-muted mb-4 max-w-2xl leading-relaxed"
            >
              AutoApply AI discovers high-quality jobs and referrals, monitors Telegram, generates personalized emails from your Gmail, and tracks everything — automatically, while you sleep.
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="text-sm text-text-muted font-medium mb-10 max-w-3xl"
            >
              100% free platform · Uses your own free GROQ AI key · No credit card needed
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 w-full sm:w-auto"
            >
              <button
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto btn-primary px-8 h-14 md:text-lg shadow-lg shadow-primary/25 flex items-center gap-2"
              >
                Get Started Free <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#how-it-works"
                className="w-full sm:w-auto btn-secondary px-8 h-14 md:text-lg bg-white border-gray-200 text-center flex items-center justify-center"
              >
                See how it works
              </a>
            </motion.div>
          </div>

          {/* Demo card */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="w-full max-w-3xl mx-auto"
          >
            <div className="relative">
              <div className="absolute -inset-4 bg-primary/10 blur-3xl rounded-full" />
              <div className="card-premium overflow-hidden border-border relative bg-white/80 backdrop-blur-xl shadow-2xl">
                <div className="bg-gray-100/50 p-3 border-b border-border flex items-center justify-between">
                  <div className="flex gap-1.5 pl-2">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-amber-400" />
                    <div className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <div className="text-[0.65rem] font-bold uppercase tracking-wider text-text-muted pr-2">AutoApply Dashboard</div>
                </div>
                <div className="p-5 sm:p-6 md:p-8 space-y-5">
                  {/* Telegram job detected */}
                  <div className="flex gap-3 sm:gap-4 items-start">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0">
                      <Send className="text-white w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                    <div className="flex-1 bg-blue-50 p-3 sm:p-4 rounded-xl rounded-tl-none border border-blue-100 overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">New job detected</span>
                        <span className="text-[0.65rem] font-bold text-gray-400 bg-white px-2 py-0.5 rounded-full">Just now</span>
                      </div>
                      <p className="text-sm font-bold text-text-primary">Backend Developer (Python) — Remote</p>
                      <p className="text-xs text-text-muted mt-0.5">Found in @python_jobs_india</p>
                    </div>
                  </div>

                  <div className="flex justify-center py-1">
                    <ArrowRight className="w-5 h-5 text-gray-300 rotate-90" />
                  </div>

                  {/* Email generated and sent */}
                  <div className="bg-white border border-emerald-200 rounded-xl p-3 sm:p-4 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                    <div className="flex items-center gap-2 mb-3 flex-wrap sm:flex-nowrap">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="text-sm font-bold text-text-primary truncate">Application email sent</span>
                      <span className="sm:ml-auto text-[0.65rem] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full shrink-0 mt-1 sm:mt-0">Automated</span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-text-muted font-medium truncate">To: hiring@techcompany.com</p>
                    <p className="text-[11px] sm:text-xs font-semibold text-text-primary mt-1 line-clamp-1">Subject: Application for Backend Developer (Python)</p>
                    <div className="mt-3 space-y-1.5">
                      <div className="h-2 bg-gray-100 rounded-full w-full" />
                      <div className="h-2 bg-gray-100 rounded-full w-5/6" />
                      <div className="h-2 bg-gray-100 rounded-full w-4/5" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-4">How it works</h2>
            <p className="text-text-muted text-base md:text-lg font-medium">Four simple steps to get started. You're up and running in under 10 minutes.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="relative"
              >
                {/* Connector */}
                {idx < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-border to-transparent z-0 -translate-y-1/2" />
                )}
                <div className="card p-6 bg-white border border-border shadow-sm hover:shadow-md transition-all hover:-translate-y-1 relative z-10">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center mb-4 shadow-md`}>
                    <step.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xs font-bold text-text-placeholder uppercase tracking-widest mb-2">Step {step.step}</div>
                  <h3 className="text-base font-bold text-text-primary mb-2 leading-snug">{step.title}</h3>
                  <p className="text-sm text-text-muted leading-relaxed font-medium">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-12">
            <button
              onClick={() => navigate('/register')}
              className="btn-primary px-10 h-14 text-base shadow-lg shadow-primary/20 inline-flex items-center gap-2"
            >
              Start now — it's free <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 md:py-32 bg-bg-secondary relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-4 px-2">Everything you need to apply faster</h2>
            <p className="text-text-muted text-base md:text-lg font-medium">
              AutoApply handles the repetitive parts so you can focus on preparing for interviews.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.07 }}
                className="card p-6 border-border shadow-sm hover:shadow-md hover:-translate-y-1 transition-all bg-white"
              >
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-4 shadow-sm", feature.color)}>
                  <feature.icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 tracking-tight">{feature.title}</h3>
                <p className="text-text-muted leading-relaxed text-sm font-medium">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Google Integration & Privacy Premium Section */}
      <section className="py-16 sm:py-24 bg-white relative z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="card-premium overflow-hidden border border-border relative bg-white shadow-2xl rounded-3xl p-8 sm:p-12"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-success to-emerald-400" />
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-success/10 text-success mb-6 shadow-sm border border-success/20">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight mb-3">Google Integration & Privacy</h2>
              <p className="text-base sm:text-lg text-text-muted font-medium max-w-2xl mx-auto">
                AutoApply AI only uses Google Gmail access to send job application emails on your behalf.
              </p>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-y-5 gap-x-8 max-w-3xl mx-auto">
              {[
                "We only use Gmail to send job application emails",
                "We do not read your inbox or personal emails",
                "We do not sell Google user data",
                "We do not use Google user data for advertising",
                "We only request the minimum permissions required",
                "You can disconnect your Google account at any time"
              ].map((text, i) => (
                <div key={i} className="flex items-start gap-3 group">
                  <div className="w-6 h-6 rounded-full bg-success/10 flex items-center justify-center shrink-0 mt-0.5 border border-success/20 group-hover:scale-110 group-hover:bg-success/20 transition-all">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                  </div>
                  <span className="text-sm sm:text-base font-bold text-text-secondary leading-snug">{text}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Free Forever CTA */}
      <section className="py-20 md:py-32 bg-white border-t border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-success/20 bg-success/5 text-success text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Free forever</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-tight px-2">
              Zero subscriptions.<br className="hidden sm:block" />
              <span className="gradient-text">Unlimited applications.</span>
            </h2>
            <p className="text-text-muted text-base md:text-lg font-medium max-w-2xl mx-auto leading-relaxed">
              AutoApply AI is completely free. You only need a free GROQ API key (get one in 60 seconds at <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold underline underline-offset-2">console.groq.com</a>) to unlock all AI-powered features.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 mt-8 text-left max-w-2xl mx-auto">
              {[
                { label: "Platform cost", value: "₹0 forever", emoji: "🎉" },
                { label: "GROQ API key", value: "Free — no card", emoji: "🔑" },
                { label: "Applications", value: "Unlimited", emoji: "🚀" },
              ].map((item) => (
                <div key={item.label} className="card p-5 bg-bg-secondary border border-border text-center">
                  <div className="text-2xl mb-2">{item.emoji}</div>
                  <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">{item.label}</p>
                  <p className="text-sm font-bold text-text-primary">{item.value}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => navigate('/register')}
              className="btn-primary px-10 h-14 text-base shadow-lg shadow-primary/25 mt-4 inline-flex items-center gap-2"
            >
              Get started — no credit card needed <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 text-white pt-16 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row justify-between gap-12 mb-12">
            {/* Brand */}
            <div className="max-w-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center">
                  <Send className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="font-bold text-lg text-white tracking-tight">AutoApply AI</span>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed font-medium">
                Automated job applications powered by AI. Connect your Telegram, add your profile, and let AutoApply do the rest.
              </p>
              <div className="flex items-center gap-4 mt-6">
                <a
                  href="https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-[#0A66C2] flex items-center justify-center transition-colors"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="w-4 h-4 text-white" />
                </a>
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=venkataaditya897@gmail.com" target="_blank" rel="noopener noreferrer"
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-primary flex items-center justify-center transition-colors"
                  aria-label="Email"
                >
                  <Mail className="w-4 h-4 text-white" />
                </a>
              </div>
            </div>

            {/* Links */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-12 gap-y-10">
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">Product</h4>
                <ul className="space-y-3">
                  <li><a href="#how-it-works" className="text-gray-400 text-sm hover:text-white transition-colors font-medium">How it works</a></li>
                  <li><a href="#features" className="text-gray-400 text-sm hover:text-white transition-colors font-medium">Features</a></li>
                  <li><button onClick={() => navigate('/register')} className="text-gray-400 text-sm hover:text-white transition-colors font-medium">Sign up free</button></li>
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">Company</h4>
                <ul className="space-y-3">
                  <li><a href="/about" target="_blank" rel="noopener noreferrer" className="text-gray-400 text-sm hover:text-white transition-colors font-medium">About</a></li>
                  <li>
                    <a
                      href="https://mail.google.com/mail/?view=cm&fs=1&to=venkataaditya897@gmail.com" target="_blank" rel="noopener noreferrer"
                      className="text-gray-400 text-sm hover:text-white transition-colors font-medium"
                    >
                      Contact
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">Legal</h4>
                <ul className="space-y-3">
                  <li><a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-gray-400 text-sm hover:text-white transition-colors font-medium">Privacy Policy</a></li>
                  <li><a href="/terms" target="_blank" rel="noopener noreferrer" className="text-gray-400 text-sm hover:text-white transition-colors font-medium">Terms & Conditions</a></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-500 text-xs">
              © 2026 AutoApply AI · All rights reserved.
            </p>
            <p className="text-gray-600 text-xs">
              Built with ❤️ by{' '}
              <a
                href="https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-white transition-colors"
              >
                Venkata Aditya
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

