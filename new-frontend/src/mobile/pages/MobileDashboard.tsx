import {
  Mail,
  Link as LinkIcon,
  FileText,
  Phone,
  Linkedin,
  Activity,
  BarChart3,
  ArrowUpRight,
  Key,
  AlertTriangle,
  X,
  Sparkles,
} from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import TimelineFilter from "@/components/TimelineFilter";
import ManualInput from "@/components/ManualInput";

interface MobileDashboardProps {
  user: any;
  stats: any;
  navigate: (path: string) => void;
  showGmailNotice: boolean;
  setShowGmailNotice: (val: boolean) => void;
  greeting: string;
  totalCompleted: number;
  pendingCount: number;
  completionRate: number;
  statCards: any[];
}

export default function MobileDashboard({
  user,
  stats,
  navigate,
  showGmailNotice,
  setShowGmailNotice,
  greeting,
  totalCompleted,
  pendingCount,
  completionRate,
  statCards
}: MobileDashboardProps) {
  return (
    <div className="flex flex-col space-y-4 animate-fade-in -mx-4 px-3 -mb-10 pt-1">
      
      {/* Header */}
      <header className="flex flex-col pb-3 border-b border-border/50">
        <h1 className="text-3xl sm:text-4xl font-black text-text-primary tracking-tight leading-tight">
          {greeting}, <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-600">
            {user?.firstName || "User"}
          </span>
        </h1>
        
        <div className="mt-4 max-w-full">
          <TimelineFilter />
        </div>
      </header>

      {/* GROQ Key Notice */}
      {user && !user.hasGroqKey && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-3 p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900 leading-tight">GROQ API Key Required</p>
              <p className="text-[11px] text-amber-700 mt-0.5 font-medium leading-snug">
                AI generation is disabled. Add key in Settings.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/settings#groq')}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95"
          >
            <Key className="w-4 h-4" />
            Add GROQ Key
          </button>
        </motion.div>
      )}

      {/* Main Stats Cards - Mobile Optimized (1 column) */}
      <div className="flex flex-col gap-4">
        
        {/* Total & Completed side by side */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl bg-white border border-border shadow-sm p-4 flex flex-col"
          >
            <div className="relative z-10 flex-1 flex flex-col justify-between">
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5 leading-tight">
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
                Total
              </p>
              <h4 className="text-4xl font-black text-text-primary tracking-tighter leading-none mt-1">
                {stats.totalJobs}
              </h4>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 text-white shadow-lg shadow-emerald-500/20 flex flex-col"
          >
            <div className="relative z-10 flex-1 flex flex-col justify-between">
              <p className="text-[10px] font-bold text-emerald-100 uppercase tracking-wider mb-2 flex items-center gap-1.5 leading-tight">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0"></span>
                Done
              </p>
              <h4 className="text-4xl font-black tracking-tighter leading-none mt-1">
                {totalCompleted}
              </h4>
            </div>
          </motion.div>
        </div>

        {/* Pending Actions (Full Width) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="relative overflow-hidden rounded-3xl bg-white border border-border shadow-sm p-5 flex flex-col"
        >
          <div className="relative z-10 flex-1 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-3">
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-2 leading-tight">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
                Pending Actions
              </p>
              <span className="text-xs font-bold text-amber-500 bg-amber-50 px-2 py-1 rounded-md">
                {completionRate}% Complete
              </span>
            </div>
            <h4 className="text-5xl font-black text-text-primary tracking-tighter leading-none">
              {pendingCount}
            </h4>
            <div className="mt-4 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden shrink-0">
              <div 
                className="h-full bg-amber-500 rounded-full transition-all duration-1000" 
                style={{ width: `${stats.totalJobs > 0 ? (pendingCount / stats.totalJobs) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Activity Breakdown Carousel / Grid */}
      <div className="pt-2">
        <h3 className="text-base font-bold text-text-primary mb-4 flex items-center gap-2 px-1">
          <Activity className="w-4 h-4 text-primary" />
          Activity Breakdown
        </h3>
        
        {/* On mobile, a 2-column grid works well for 4 items, then a full width for the 5th */}
        <div className="grid grid-cols-2 gap-3">
          {statCards.map((stat, i) => {
            const progress = stat.total > 0 ? (stat.done / stat.total) * 100 : 0;
            const isLast = i === statCards.length - 1;
            return (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                key={i}
                className={cn(
                  "relative overflow-hidden rounded-[1.25rem] bg-white border border-border p-3.5 shadow-sm flex flex-col justify-between",
                  isLast ? "col-span-2" : ""
                )}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center shadow-inner", stat.bg, stat.color, stat.border, "border")}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold text-text-muted bg-gray-50 px-2 py-1 rounded-lg">
                    {Math.round(progress)}%
                  </span>
                </div>
                
                <div>
                  <h4 className="text-2xl font-black text-text-primary tracking-tight leading-none mb-1">
                    {stat.done}<span className="text-xs text-text-muted font-bold ml-1 tabular-nums">/{stat.total}</span>
                  </h4>
                  <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">
                    {stat.label}
                  </p>
                </div>
                
                <div className="h-1.5 w-full bg-gray-50 rounded-full overflow-hidden mt-3 shrink-0">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1, delay: 0.5 + i * 0.1 }}
                    className={cn("h-full rounded-full", stat.progressBg)}
                  ></motion.div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Manual Input embedded */}
      <div className="pt-2 pb-0">
        <ManualInput />
      </div>

    </div>
  );
}
