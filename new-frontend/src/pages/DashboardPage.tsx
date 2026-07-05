import { useState, useEffect } from "react";
import {
  Mail,
  Link as LinkIcon,
  FileText,
  Phone,
  Linkedin,
  Sparkles,
  Activity,
  BarChart3,
  ArrowUpRight,
  RefreshCw,
  Key,
  AlertTriangle,
  X,
  Info,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTimeline } from "@/context/TimelineContext";
import API from "@/services/api";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import ManualInput from "@/components/ManualInput";
import TimelineFilter from "@/components/TimelineFilter";
import { useWebSocket } from "@/context/WebSocketContext";
import { useNavigate } from "react-router-dom";
import { isMobileApp } from "@/mobile/utils/platform";
import MobileDashboard from "@/mobile/pages/MobileDashboard";

export default function DashboardPage() {
  const { user } = useAuth();
  const { selectedTimeline } = useTimeline();
  const { lastUpdate } = useWebSocket();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    totalJobs: 0,
    emails: { done: 0, total: 0 },
    links: { done: 0, total: 0 },
    forms: { done: 0, total: 0 },
    phones: { done: 0, total: 0 },
    linkedin: { done: 0, total: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showGmailNotice, setShowGmailNotice] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      // Don't show full loading on timeline change, only on first load
      if (stats.totalJobs === 0) setLoading(true);
      try {
        const range = selectedTimeline.toLowerCase();
        const response = await API.get(`/analytics/dashboard?range=${range}`);

        const data = response.data;
        const processedStats = {
          totalJobs: data.total_jobs,

          emails: {
            done: data.emails.sent,
            total: data.emails.total,
          },

          links: {
            done: data.links.sent,
            total: data.links.total,
          },

          forms: {
            done: data.forms.sent,
            total: data.forms.total,
          },

          phones: {
            done: data.phones.sent,
            total: data.phones.total,
          },

          linkedin: {
            done: data.linkedin.sent,
            total: data.linkedin.total,
          },
        };

        setStats(processedStats);
      } catch (error) {
        console.error(error);
        setError("Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [selectedTimeline, lastUpdate, refreshTrigger]);

  const refreshData = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const statCards = [
    {
      label: "Emails Applied",
      done: stats.emails.done,
      total: stats.emails.total,
      icon: Mail,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      progressBg: "bg-blue-500",
      border: "border-blue-500/20",
      gradient: "from-blue-500/20 to-transparent",
    },
    {
      label: "Apply Links",
      done: stats.links.done,
      total: stats.links.total,
      icon: LinkIcon,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      progressBg: "bg-amber-500",
      border: "border-amber-500/20",
      gradient: "from-amber-500/20 to-transparent",
    },
    {
      label: "LinkedIn Applied",
      done: stats.linkedin.done,
      total: stats.linkedin.total,
      icon: Linkedin,
      color: "text-indigo-500",
      bg: "bg-indigo-500/10",
      progressBg: "bg-indigo-500",
      border: "border-indigo-500/20",
      gradient: "from-indigo-500/20 to-transparent",
    },
    {
      label: "Forms Submitted",
      done: stats.forms.done,
      total: stats.forms.total,
      icon: FileText,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      progressBg: "bg-emerald-500",
      border: "border-emerald-500/20",
      gradient: "from-emerald-500/20 to-transparent",
    },
    {
      label: "Phone Calls",
      done: stats.phones.done,
      total: stats.phones.total,
      icon: Phone,
      color: "text-rose-500",
      bg: "bg-rose-500/10",
      progressBg: "bg-rose-500",
      border: "border-rose-500/20",
      gradient: "from-rose-500/20 to-transparent",
    },
  ];

  const currentTime = new Date();
  const hour = currentTime.getHours();
  let greeting = "Good morning";
  if (hour >= 12 && hour < 17) greeting = "Good afternoon";
  if (hour >= 17) greeting = "Good evening";

  const totalCompleted =
    stats.emails.done +
    stats.links.done +
    stats.linkedin.done +
    stats.forms.done +
    stats.phones.done;

  const pendingCount = Math.max(0, stats.totalJobs - totalCompleted);
  
  const completionRate = stats.totalJobs > 0 ? Math.round((totalCompleted / stats.totalJobs) * 100) : 0;

  if (loading && stats.totalJobs === 0)
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="relative w-16 h-16 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin"></div>
          <div className="absolute inset-2 rounded-full border-r-2 border-indigo-400 animate-pulse"></div>
          <div className="absolute inset-4 rounded-full border-b-2 border-emerald-400 animate-spin"></div>
        </div>
      </div>
    );
  if (error) {
    return <div className="card p-6 text-red-500 bg-red-50/50 border-red-100">{error}</div>;
  }

  if (isMobileApp()) {
    return (
      <MobileDashboard 
        user={user}
        stats={stats}
        navigate={navigate}
        showGmailNotice={showGmailNotice}
        setShowGmailNotice={setShowGmailNotice}
        greeting={greeting}
        totalCompleted={totalCompleted}
        pendingCount={pendingCount}
        completionRate={completionRate}
        statCards={statCards}
      />
    );
  }

  return (
    <div className="space-y-5 animate-fade-in pb-8 relative">
      {/* Background ambient glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl mix-blend-multiply"></div>
        <div className="absolute top-40 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-3xl mix-blend-multiply"></div>
      </div>

      <header className="flex flex-col pb-4 border-b border-border/50">
        <div className="flex flex-col">
          
          <h1 className="text-3xl md:text-4xl font-extrabold text-text-primary tracking-tight flex flex-wrap items-center gap-x-2 sm:gap-x-3 w-full leading-tight">
            <span className="shrink-0">{greeting},</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-600 py-1 break-words">
              {user?.firstName || "User"}
            </span>
          </h1>
          
          <p className="text-sm text-text-muted font-medium mt-1">
            Here's what's happening with your automated job applications today.
          </p>
        </div>
        
        <div className="flex items-center gap-3 mt-5 max-w-full w-fit">
          <div className="min-w-0">
            <TimelineFilter />
          </div>
          <button 
            onClick={refreshData}
            className={cn("p-2 bg-white text-text-muted hover:text-primary hover:bg-primary/10 border border-border shadow-sm rounded-lg transition-colors cursor-pointer shrink-0", isMobileApp() && "hidden")}
            title="Refresh Dashboard"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin text-primary")} />
          </button>
        </div>
      </header>

      {/* GROQ API Key Banner — shows if user hasn't configured their key */}
      {user && !user.hasGroqKey && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">GROQ API Key Required</p>
              <p className="text-xs text-amber-700 mt-0.5 font-medium">
                AI email and LinkedIn generation is disabled. Add your free GROQ API key in Settings to activate all features.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/settings#groq')}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-colors flex-shrink-0"
          >
            <Key className="w-3.5 h-3.5" />
            Add GROQ Key
          </button>
        </motion.div>
      )}

      {/* Gmail Connection Notice - Dismissible */}
      {user && !user.isGoogleConnected && showGmailNotice && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-3 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 shadow-sm relative mt-4"
        >
          <button 
            onClick={() => setShowGmailNotice(false)}
            className="absolute top-3 right-3 text-indigo-400 hover:text-indigo-600 transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
          
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 border border-indigo-200 flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 text-indigo-600" />
            </div>
            <div className="flex-1 pr-6">
              <h4 className="text-sm font-bold text-indigo-900">Gmail Integration Status</h4>
              <p className="text-xs text-indigo-700 mt-1">Google OAuth verification is currently under review.</p>
              
              <div className="mt-3 text-xs text-indigo-800 bg-white/60 p-3 rounded-lg border border-indigo-100/50">
                <p className="font-semibold mb-1">If you see Google's "This app isn't verified" screen:</p>
                <ol className="list-decimal list-inside space-y-0.5 ml-1 mb-3">
                  <li>Click <strong>Advanced</strong></li>
                  <li>Click <strong>Go to AutoApply AI</strong></li>
                  <li>Continue with Gmail connection</li>
                </ol>
                
                <p className="font-semibold mb-1">AutoApply AI only uses Gmail to send job application emails on your behalf:</p>
                <ul className="space-y-0.5 ml-1 mb-2">
                  <li className="flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-indigo-400"></div> We do not read your inbox</li>
                  <li className="flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-indigo-400"></div> We do not sell your data</li>
                  <li className="flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-indigo-400"></div> We do not use your data for advertising</li>
                  <li className="flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-indigo-400"></div> You can disconnect Gmail at any time from Settings</li>
                </ul>
                <p className="text-[10px] text-indigo-500 italic mt-2">This warning will disappear once Google's review process is completed.</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Main Stats Overview - Premium Glassmorphic Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-white border border-border shadow-lg shadow-black/5 p-4 md:p-6 group hover:shadow-xl transition-all duration-300 flex flex-col"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity group-hover:scale-110 duration-500 hidden md:block">
            <Activity className="w-24 h-24 text-primary" />
          </div>
          <div className="relative z-10 flex-1 flex flex-col justify-between">
            <p className="text-[10px] sm:text-xs md:text-sm font-bold text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5 md:gap-2 leading-tight">
              <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-primary shrink-0"></span>
              Total Opportunities
            </p>
            <div className="flex items-end gap-3 mt-1">
              <h4 className="text-3xl md:text-5xl font-black text-text-primary tracking-tighter leading-none">
                {stats.totalJobs}
              </h4>
            </div>
            <div className="mt-3 md:mt-4 h-1 md:h-1.5 w-full bg-gray-100 rounded-full overflow-hidden shrink-0">
              <div className="h-full bg-primary rounded-full w-full"></div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 md:p-6 text-white shadow-lg shadow-emerald-500/20 group hover:shadow-xl hover:shadow-emerald-500/30 transition-all duration-300 hover:-translate-y-1 flex flex-col"
        >
          <div className="absolute -right-4 -bottom-4 opacity-20 group-hover:scale-110 transition-transform duration-500 hidden md:block">
            <BarChart3 className="w-32 h-32" />
          </div>
          <div className="relative z-10 flex-1 flex flex-col justify-between">
            <p className="text-[10px] sm:text-xs md:text-sm font-bold text-emerald-100 uppercase tracking-wider mb-2 flex items-center gap-1.5 md:gap-2 leading-tight">
              <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-white animate-pulse shrink-0"></span>
              Completed Tasks
            </p>
            <div className="flex items-end gap-3 mt-1">
              <h4 className="text-3xl md:text-5xl font-black tracking-tighter leading-none">
                {totalCompleted}
              </h4>
            </div>
            <div className="mt-3 md:mt-4 flex items-center gap-1 md:gap-2 text-[10px] md:text-sm font-medium text-emerald-100 shrink-0">
              <ArrowUpRight className="w-3 h-3 md:w-4 md:h-4" />
              <span>{completionRate}% rate</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="col-span-2 lg:col-span-1 relative overflow-hidden rounded-2xl bg-white border border-border shadow-lg shadow-black/5 p-4 md:p-6 group hover:shadow-xl transition-all duration-300 flex flex-col"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent"></div>
          <div className="relative z-10 flex-1 flex flex-col justify-between">
            <p className="text-[10px] sm:text-xs md:text-sm font-bold text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5 md:gap-2 leading-tight">
              <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-amber-500 shrink-0"></span>
              Pending Actions
            </p>
            <div className="flex items-end gap-3 mt-1">
              <h4 className="text-3xl md:text-5xl font-black text-text-primary tracking-tighter leading-none">
                {pendingCount}
              </h4>
            </div>
            <div className="mt-3 md:mt-4 h-1 md:h-1.5 w-full bg-gray-100 rounded-full overflow-hidden shrink-0">
              <div 
                className="h-full bg-amber-500 rounded-full transition-all duration-1000" 
                style={{ width: `${stats.totalJobs > 0 ? (pendingCount / stats.totalJobs) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="pt-4">
        <h3 className="text-lg font-bold text-text-primary mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          Activity Breakdown
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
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
                  "group relative overflow-hidden rounded-xl bg-white border border-border p-3 md:p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1",
                  isLast ? "col-span-2 lg:col-span-1" : ""
                )}
              >
                <div className={cn("absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 bg-gradient-to-br", stat.gradient)}></div>
                
                <div className="relative z-10 flex flex-col h-full justify-between gap-3 md:gap-4">
                  <div className="flex justify-between items-start">
                    <div className={cn("w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center shadow-inner", stat.bg, stat.color, stat.border, "border")}>
                      <stat.icon className="w-4 h-4 md:w-5 md:h-5" />
                    </div>
                    <span className="text-[10px] md:text-xs font-bold text-text-muted bg-gray-100 px-1.5 py-0.5 md:px-2 md:py-1 rounded-md">
                      {Math.round(progress)}%
                    </span>
                  </div>
                  
                  <div>
                    <h4 className="text-xl md:text-2xl font-black text-text-primary tracking-tight tabular-nums leading-none mb-1">
                      {stat.done}<span className="text-xs md:text-sm text-text-muted font-bold">/{stat.total}</span>
                    </h4>
                    <p className="text-[10px] md:text-[11px] font-bold text-text-muted uppercase tracking-wider truncate">
                      {stat.label}
                    </p>
                  </div>
                  
                  {/* Progress bar */}
                  <div className="h-1 md:h-1.5 w-full bg-gray-100 rounded-full overflow-hidden mt-0.5 md:mt-1 shrink-0">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 1, delay: 0.5 + i * 0.1 }}
                      className={cn("h-full rounded-full", stat.progressBg)}
                    ></motion.div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">
        <div className="lg:col-span-12">
          <div className="bg-white rounded-2xl border border-border shadow-lg shadow-black/5 overflow-hidden">
            <div className="border-b border-border bg-gray-50/50 p-4 sm:px-6">
              <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                Manual Job Entry
              </h3>
            </div>
            <div className="p-4 sm:p-6">
              <ManualInput />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

