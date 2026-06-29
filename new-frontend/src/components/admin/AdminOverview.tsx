import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import { TrendingUp, Users, Send, Mail, Briefcase, Key } from 'lucide-react';

export default function AdminOverview({ stats }: { stats: any }) {
  if (!stats) return null;

  const chartData = stats.chartData || [];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Total Users', value: stats.totalUsers || 0, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'With GROQ Key', value: stats.usersWithGroqKey || 0, icon: Key, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Active Bots', value: stats.activeBots || 0, icon: TrendingUp, color: 'text-purple-500', bg: 'bg-purple-500/10' },
          { label: 'Jobs Scraped Today', value: stats.jobsToday || 0, icon: Briefcase, color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { label: 'Emails Sent', value: stats.emailsToday || 0, icon: Mail, color: 'text-pink-500', bg: 'bg-pink-500/10' },
          { label: 'Broadcasts', value: stats.broadcastsToday || 0, icon: Send, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
        ].map((stat, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            key={i} 
            className="card p-4 bg-white border border-border shadow-sm flex flex-col justify-center relative overflow-hidden group"
          >
            <div className={cn("absolute -right-4 -bottom-4 w-16 h-16 rounded-full opacity-20 blur-2xl transition-all group-hover:scale-150 group-hover:opacity-30", stat.bg)} />
            <div className="flex items-center gap-2 mb-2">
              <div className={cn("w-6 h-6 rounded-md flex items-center justify-center", stat.bg, stat.color)}>
                <stat.icon className="w-3.5 h-3.5" />
              </div>
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{stat.label}</p>
            </div>
            <h4 className="text-2xl font-extrabold text-text-primary tracking-tight">{stat.value}</h4>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Jobs Processed Chart */}
        <div className="card p-5 bg-white border border-border shadow-sm">
          <div className="mb-6 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-text-primary uppercase tracking-tight">Platform Usage</h3>
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Jobs Scraped (Last 7 Days)</p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorJobs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)', fontWeight: 600, fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="jobs" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorJobs)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
