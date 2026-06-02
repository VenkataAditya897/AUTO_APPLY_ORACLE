import { useNavigate } from 'react-router-dom';
import { 
  Send, 
  CheckCircle2, 
  Zap, 
  MessageSquare, 
  Users, 
  ShieldCheck, 
  ArrowRight,
  Menu,
  X,
  PlayCircle,
  LayoutGrid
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

  const features = [
    {
      title: "Daily Job Delivery",
      description: "Get new job opportunities delivered directly to your personal feed every single day.",
      icon: Zap,
      color: "bg-primary-light text-primary"
    },
    {
      title: "Auto-Generated Application Emails",
      description: "We write professional application emails tailored to the job and your resume.",
      icon: MessageSquare,
      color: "bg-success-light text-success"
    },
    {
      title: "Telegram Job Monitoring",
      description: "We monitor multiple Telegram job channels so you never miss an opportunity.",
      icon: Send,
      color: "bg-primary-light text-primary"
    },
    {
      title: "Chrome Autofill Extension",
      description: "Use our Chrome extension to instantly fill out repetitive forms anywhere on the web.",
      icon: LayoutGrid,
      color: "bg-warning-light text-warning"
    },
    {
      title: "Application Tracking",
      description: "Track all sent applications and pending items in one organized dashboard.",
      icon: CheckCircle2,
      color: "bg-success-light text-success"
    }
  ];

  return (
    <div className="min-h-screen bg-bg">
      {/* Navbar */}
      <nav className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled ? "bg-white/95 backdrop-blur-md border-b border-border py-4 shadow-sm" : "bg-transparent py-6"
      )}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-sm">
              <Send className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl text-text-primary tracking-tight">AutoApply.ai</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">How it works</a>
            <a href="#pricing" className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Pricing</a>
            <button onClick={() => navigate('/coming-soon')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Coming Soon</button>
            <div className="w-px h-4 bg-border mx-2" />
            <button onClick={() => navigate('/login')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">Login</button>
            <button onClick={() => navigate('/register')} className="btn-primary">Get Started</button>
          </div>

          <button className="md:hidden text-text-primary" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-32 pb-20 overflow-hidden bg-gradient-to-b from-blue-50/50 via-white to-indigo-50/30">
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:24px_24px] opacity-60" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/10 blur-[100px] rounded-full pointer-events-none" />
        
        <div className="max-w-5xl mx-auto px-6 flex flex-col items-center relative z-10 w-full">
          <div className="text-center flex flex-col items-center w-full">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-bold mb-8 uppercase tracking-wider"
            >
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span>Job Application Automation</span>
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-text-primary tracking-tight leading-[1.1] mb-6 max-w-4xl"
            >
              Apply to Jobs <br className="hidden sm:block" />
              <span className="gradient-text">Automatically</span> with AI
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-base sm:text-lg md:text-xl text-text-muted mb-10 max-w-2xl leading-relaxed"
            >
              AutoApply monitors Telegram job channels, reads job posts, and sends personalized email applications on your behalf.
            </motion.p>
            
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 w-full sm:w-auto"
            >
              <button 
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto btn-primary px-8 h-12 md:h-14 md:text-lg shadow-lg shadow-primary/25"
              >
                Get Started Free
              </button>
              <button className="w-full sm:w-auto btn-secondary px-8 h-12 md:h-14 md:text-lg bg-white border-gray-200">
                See How It Works
              </button>
            </motion.div>
          </div>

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
                  <div className="text-[0.65rem] font-bold uppercase tracking-wider text-text-muted pr-2">Preview Terminal</div>
                </div>
                <div className="p-6 md:p-8 space-y-6">
                  <div className="flex gap-4 items-start">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center p-3 shadow-lg shrink-0">
                      <Send className="text-white w-full h-full" />
                    </div>
                    <div className="flex-1 bg-white p-5 rounded-2xl rounded-tl-none border border-gray-100 shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-primary uppercase tracking-wider">New Message Detected</span>
                        <span className="text-[0.65rem] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-full">Just now</span>
                      </div>
                      <p className="text-base font-bold text-text-primary">React Developer Needed (Remote)</p>
                      <p className="text-sm text-text-muted mt-1">Found in @global_tech_jobs</p>
                    </div>
                  </div>
                  
                  <div className="flex justify-center py-2 relative">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-px h-full bg-gradient-to-b from-gray-200 to-transparent" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 rotate-90 relative z-10 bg-white/80 rounded-full" />
                  </div>

                  <div className="card p-5 border-gray-100 bg-white shadow-md relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-success" />
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-success" />
                        <span className="text-sm font-bold text-text-primary">Application Sent Successfully</span>
                      </div>
                      <PlayCircle className="w-5 h-5 text-primary opacity-50" />
                    </div>
                    <div className="space-y-3">
                      <div className="w-full h-2.5 bg-gray-50 rounded-full overflow-hidden">
                         <div className="w-full h-full bg-success/20 rounded-full" />
                      </div>
                      <div className="w-[85%] h-2.5 bg-gray-50 rounded-full overflow-hidden">
                         <div className="w-full h-full bg-success/20 rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 md:py-32 bg-bg-secondary relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16 md:mb-24">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 uppercase">Complete Job Automation</h2>
            <p className="text-text-muted text-base md:text-lg font-medium">Our AI handles the entire process from discovery to delivery.</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
            {features.map((feature, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="card p-6 border-border shadow-sm hover:translate-y-[-4px] transition-all bg-white"
              >
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-4 shadow-sm", feature.color)}>
                  <feature.icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 tracking-tight uppercase">{feature.title}</h3>
                <p className="text-text-muted leading-relaxed text-[11px] font-medium">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works Section */}
      <section id="how-it-works" className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-20">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight uppercase">Simple Setup</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-12 md:gap-16 relative">
            {[
              {
                step: "1",
                title: "Connect",
                description: "Link your Telegram and add job channels to monitor."
              },
              {
                step: "2",
                title: "Profile",
                description: "Fill in skills, experience, and upload your resume."
              },
              {
                step: "3",
                title: "Automate",
                description: "AutoApply monitors, generates, and sends applications."
              }
            ].map((step, idx) => (
              <div key={idx} className="flex flex-col items-center text-center">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white text-base font-bold mb-4 shadow-lg">
                  {step.step}
                </div>
                <h3 className="text-base font-bold mb-2 tracking-tight uppercase">{step.title}</h3>
                <div className="card p-4 bg-bg-secondary w-full border border-border">
                  <p className="text-text-muted text-[11px] font-medium leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 md:py-32 bg-bg-secondary border-t border-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-20">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight uppercase">Transparent Pricing</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Free */}
            <div className="card p-6 flex flex-col bg-white hover:shadow-lg transition-all duration-300">
              <div className="mb-4">
                <h3 className="text-base font-bold text-text-primary">7-Day Free Trial</h3>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-extrabold text-text-primary">₹0</span>
                  <span className="text-text-muted text-xs font-medium">/ 7 days</span>
                </div>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                {[
                  "Jobs sent directly to your account",
                  "5 job applications limit",
                  "1 Telegram channel monitored", 
                  "Auto-generated emails"
                ].map(item => (
                  <li key={item} className="flex items-center gap-2 text-text-secondary text-[11px] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
              <button 
                onClick={() => navigate('/register')}
                className="btn-secondary w-full h-10 text-[10px] font-bold uppercase tracking-wider"
              >
                Get Started
              </button>
            </div>

            {/* Pro */}
            <div className="card p-6 border-2 border-primary relative flex flex-col shadow-xl bg-white transform md:-translate-y-4 hover:-translate-y-6 transition-transform duration-300">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-white text-[10px] font-bold px-3 py-0.5 rounded-full uppercase tracking-widest">
                Popular
              </div>
              <div className="mb-4">
                <h3 className="text-base font-bold text-text-primary">Pro</h3>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-extrabold text-text-primary">₹299</span>
                  <span className="text-text-muted text-xs font-medium">/month</span>
                </div>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                {[
                  "Jobs sent directly to your account",
                  "150 job applications / month", 
                  "5 Telegram channels monitored", 
                  "Auto-generated emails",
                  "Chrome autofill extension"
                ].map(item => (
                  <li key={item} className="flex items-center gap-2 text-text-secondary text-[11px] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
              <button 
                onClick={() => navigate('/register')}
                className="btn-primary w-full h-10 text-[10px] font-bold uppercase tracking-wider shadow-md shadow-primary/20"
              >
                Get Started
              </button>
            </div>

            {/* Power */}
            <div className="card p-6 flex flex-col bg-white hover:shadow-lg transition-all duration-300">
              <div className="mb-4">
                <h3 className="text-base font-bold text-text-primary">Power</h3>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-extrabold text-text-primary">₹999</span>
                  <span className="text-text-muted text-xs font-medium">/month</span>
                </div>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                {[
                  "Jobs sent directly to your account",
                  "Unlimited job applications", 
                  "Unlimited Telegram channels",
                  "Auto-generated emails",
                  "Chrome autofill extension",
                  "Priority processing"
                ].map(item => (
                  <li key={item} className="flex items-center gap-2 text-text-secondary text-[11px] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
              <button 
                onClick={() => navigate('/register')}
                className="btn-secondary w-full h-10 text-[10px] font-bold uppercase tracking-wider"
              >
                Get Started
              </button>
            </div>
          </div>

          <div className="mt-16 text-center">
            <button 
              onClick={() => navigate('/pricing')}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold bg-white border border-border shadow-sm hover:shadow-md hover:bg-gray-50 transition-all text-sm text-text-primary group"
            >
              See detailed view <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-border pt-20 pb-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row justify-between gap-12 mb-16">
            <div className="max-w-sm">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center">
                  <Send className="w-3 h-3 text-white" />
                </div>
                <span className="font-bold text-lg text-text-primary tracking-tight">AutoApply.ai</span>
              </div>
              <p className="text-text-muted text-sm leading-relaxed font-medium">
                Automate your job search with the world's most powerful AI-driven application platform.
              </p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-12 gap-y-10">
              {[
                { title: "Product", links: [{ name: "Features", path: "#features" }, { name: "Pricing", path: "#pricing" }, { name: "Coming Soon", path: "/coming-soon" }] },
                { title: "Company", links: [{ name: "About", path: "#" }, { name: "Terms", path: "#" }, { name: "Privacy", path: "#" }] },
                { title: "Connect", links: [{ name: "Twitter", path: "#" }, { name: "LinkedIn", path: "#" }, { name: "GitHub", path: "#" }] }
              ].map(group => (
                <div key={group.title}>
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-widest mb-4">{group.title}</h4>
                  <ul className="space-y-3">
                    {group.links.map(link => (
                      <li key={link.name}>
                        <a 
                          href={link.path.startsWith('#') ? link.path : undefined} 
                          onClick={link.path.startsWith('/') ? (e) => { e.preventDefault(); navigate(link.path); } : undefined}
                          className="text-text-muted text-sm hover:text-primary transition-colors cursor-pointer"
                        >
                          {link.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          
          <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-text-muted text-xs">
              © 2026 AutoApply.ai · All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <span className="text-[10px] font-bold uppercase tracking-widest text-text-placeholder italic">Professional Edition</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
