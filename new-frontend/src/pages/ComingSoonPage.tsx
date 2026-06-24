import { useNavigate } from 'react-router-dom';
import { Send, ArrowLeft, Users, LayoutGrid, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

export default function ComingSoonPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Navbar */}
      <nav className="bg-white/95 backdrop-blur-md border-b border-border py-4 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-sm">
              <Send className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl text-text-primary tracking-tight">AutoApply AI</span>
          </div>

          <button 
            onClick={() => navigate('/')} 
            className="flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl mx-auto px-6 py-20 w-full flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 blur-[100px] rounded-full pointer-events-none -z-10" />

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-bold mb-6 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>In Development</span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-text-primary tracking-tight mb-6">
            Exciting New Features <br />
            <span className="gradient-text">Coming Soon</span>
          </h1>
          <p className="text-lg text-text-muted max-w-2xl mx-auto">
            We are working hard to expand our ecosystem. Here's a sneak peek at what we're building next to supercharge your job search.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8 w-full max-w-4xl relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-8 border-border bg-white shadow-xl shadow-black/5 hover:-translate-y-1 transition-all"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center mb-6">
              <Users className="w-7 h-7 text-indigo-600" />
            </div>
            <h3 className="text-xl font-bold text-text-primary mb-3 uppercase tracking-tight">Exclusive Job Community</h3>
            <p className="text-text-muted leading-relaxed font-medium mb-6">
              A private ecosystem for job seekers and recruiters. We will share hand-picked, verified, and high-quality job postings daily that you won't find on traditional job boards.
            </p>
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div className="bg-indigo-500 w-[65%] h-full rounded-full relative">
                <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]" />
              </div>
            </div>
            <p className="text-xs font-bold text-text-placeholder mt-3 text-right uppercase">65% Complete</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-8 border-border bg-white shadow-xl shadow-black/5 hover:-translate-y-1 transition-all"
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-6">
              <LayoutGrid className="w-7 h-7 text-amber-500" />
            </div>
            <h3 className="text-xl font-bold text-text-primary mb-3 uppercase tracking-tight">Smart Autofill Extensions</h3>
            <p className="text-text-muted leading-relaxed font-medium mb-6">
              Powerful Chrome extensions to instantly fill out repetitive forms, Google forms, and tedious application portals anywhere on the web using your saved profile data.
            </p>
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div className="bg-amber-500 w-[80%] h-full rounded-full relative">
                <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]" />
              </div>
            </div>
            <p className="text-xs font-bold text-text-placeholder mt-3 text-right uppercase">80% Complete</p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

