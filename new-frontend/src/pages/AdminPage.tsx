import { useState, useEffect } from 'react';
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  ShieldCheck, 
  MoreHorizontal, 
  Search, 
  ArrowUpRight,
  UserPlus,
  MessageSquare,
  X
} from 'lucide-react';
import API from '@/services/api';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/context/AuthContext';

export default function AdminPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'users' | 'feedback'>('users');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('FREE');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, usersRes, feedbackRes] = await Promise.all([
          API.get('/admin/stats'), 
          API.get('/admin/users'),
          API.get('/feedback/')
        ]);
        
        setStats(statsRes.data);
        setUsers(usersRes.data);
        setFeedbacks(feedbackRes.data);
      } catch (error) {
        console.error('Failed to fetch admin data', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
    
    // Auto-refresh every 10 seconds for dynamic updates
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (user?.email !== 'venkataaditya897@gmail.com') {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-4">
        <ShieldCheck className="w-16 h-16 text-error" />
        <h2 className="text-2xl font-bold text-text-primary">Unauthorized Access</h2>
        <p className="text-sm text-text-muted">You do not have administrative privileges to view this page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary tracking-tight">System Pulse</h1>
          <p className="text-xs text-text-muted mt-1 font-medium">Administrative oversight and platform metrics.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary h-10 px-5 text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
            Export Logs
          </button>
          <button className="btn-primary h-10 px-5 text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
            <UserPlus className="w-3.5 h-3.5" /> Inject Admin
          </button>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats && [
          { label: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-indigo-600', trend: 'Live' },
          { label: 'Active Identities', value: stats.totalUsers.toLocaleString(), icon: Users, color: 'text-primary', trend: 'Live' },
          { label: 'Signal Clusters', value: stats.activeSubscriptions, icon: ArrowUpRight, color: 'text-amber-600', trend: '+8.1%' },
          { label: 'Scan Conversion', value: stats.conversionRate, icon: TrendingUp, color: 'text-success', trend: '+2.4%' },
        ].map((stat, i) => (
          <div key={stat.label} className="card p-5 bg-white border border-border shadow-sm group">
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 bg-bg-secondary rounded-xl flex items-center justify-center border border-border group-hover:scale-105 transition-transform">
                <stat.icon className={cn("w-4.5 h-4.5", stat.color)} />
              </div>
              <span className="badge badge-green px-1.5 py-0.5 text-[8px] font-bold">{stat.trend}</span>
            </div>
            <div className="space-y-0.5">
              <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">{stat.label}</p>
              <h4 className="text-xl font-extrabold text-text-primary">{stat.value}</h4>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border mb-6">
        <button
          onClick={() => setActiveTab('users')}
          className={cn(
            "px-6 py-3 text-sm font-bold uppercase tracking-wider border-b-2 transition-colors",
            activeTab === 'users' ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text-primary"
          )}
        >
          Identity Registry
        </button>
        <button
          onClick={() => setActiveTab('feedback')}
          className={cn(
            "px-6 py-3 text-sm font-bold uppercase tracking-wider border-b-2 transition-colors flex items-center gap-2",
            activeTab === 'feedback' ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text-primary"
          )}
        >
          Feedback Stream
          {feedbacks.length > 0 && (
            <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-[10px]">
              {feedbacks.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'users' ? (
      <div className="space-y-5">
        {/* User Management Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-text-primary uppercase tracking-tight">Identity Registry</h3>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
            <input 
              type="text" 
              placeholder="Filter by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input h-9 pl-9 text-xs"
            />
          </div>
        </div>

        <div className="card bg-white border border-border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-bg-secondary border-b border-border">
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">Node Subject</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase tracking-wider">Plan</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase tracking-wider text-center">Inception</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase tracking-wider text-right">Spent</th>
                  <th className="px-5 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-bg-secondary transition-colors group">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-text-primary text-white flex items-center justify-center font-bold text-[10px] shadow-sm group-hover:scale-105 transition-transform">
                          {user.name.split(' ').map((n: string) => n[0]).join('')}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-text-primary uppercase tracking-tight">{user.name}</p>
                          <p className="text-[9px] font-semibold text-text-muted uppercase tracking-wider">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn(
                        "badge h-5 px-2.5 text-[9px] font-bold uppercase tracking-wider",
                        user.status === 'ACTIVE' ? "badge-green" : "badge-gray opacity-50"
                      )}>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn(
                        "badge h-5 px-2.5 text-[9px] font-bold uppercase tracking-wider",
                        user.plan === 'PRO' ? "badge-blue" : user.plan === 'POWER' ? "bg-amber-100 text-amber-800" : "badge-gray"
                      )}>
                        {user.plan}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center text-[9px] font-bold text-text-muted uppercase tracking-wider">
                      {user.joined}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-text-primary text-xs">
                      ₹{user.revenue.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button 
                        onClick={() => { setSelectedUser(user); setSelectedPlan(user.plan); }}
                        className="p-1.5 text-text-placeholder hover:text-primary transition-colors"
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {filteredUsers.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-text-placeholder text-[10px] font-bold uppercase tracking-widest italic animate-pulse">No matches identified</p>
            </div>
          )}
          
          <div className="p-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 bg-bg-secondary/30">
            <p className="text-[9px] text-text-muted font-bold uppercase tracking-wider">Stream: {filteredUsers.length} of {stats?.totalUsers || 0} identities</p>
            <div className="flex gap-2">
              <button disabled className="btn-secondary h-8 px-2.5 text-[10px] opacity-40 cursor-not-allowed">
                 Prev
              </button>
              <button disabled className="btn-secondary h-8 px-2.5 text-[10px] opacity-40 cursor-not-allowed">
                 Next
              </button>
            </div>
          </div>
        </div>
      </div>
      ) : (
      <div className="space-y-4">
        {/* Feedback Section */}
        {feedbacks.length === 0 ? (
          <div className="card p-12 text-center bg-white border-dashed border-2 border-border">
            <MessageSquare className="w-12 h-12 text-border mx-auto mb-4" />
            <h3 className="text-lg font-bold text-text-primary">No feedback yet</h3>
            <p className="text-text-muted text-sm mt-1">When users submit anonymous feedback, it will appear here.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {feedbacks.map((fb) => (
              <div key={fb.id} className="card p-6 bg-white border border-border shadow-sm">
                <div className="flex items-center gap-2 mb-3 text-text-muted text-xs font-bold uppercase tracking-wider">
                  <MessageSquare className="w-4 h-4" />
                  <span>Anonymous User</span>
                  <span className="mx-2 opacity-30">•</span>
                  <span>{new Date(fb.created_at).toLocaleString()}</span>
                </div>
                <p className="text-text-primary font-medium whitespace-pre-wrap">{fb.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* User Management Modal */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="flex items-center justify-between p-5 border-b border-border bg-bg-secondary/30">
                <h3 className="font-extrabold text-text-primary">Manage User Access</h3>
                <button onClick={() => setSelectedUser(null)} className="text-text-placeholder hover:text-text-primary">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-lg shadow-sm">
                    {selectedUser.name.split(' ').map((n: string) => n[0]).join('')}
                  </div>
                  <div>
                    <h4 className="font-bold text-text-primary text-lg">{selectedUser.name}</h4>
                    <p className="text-xs text-text-muted font-medium">{selectedUser.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-bg-secondary rounded-lg border border-border">
                    <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Status</p>
                    <p className="text-xs font-bold text-text-primary">{selectedUser.status}</p>
                  </div>
                  <div className="p-3 bg-bg-secondary rounded-lg border border-border">
                    <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Joined</p>
                    <p className="text-xs font-bold text-text-primary">{selectedUser.joined}</p>
                  </div>
                  <div className="p-3 bg-bg-secondary rounded-lg border border-border col-span-2">
                    <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Total Spent</p>
                    <p className="text-xs font-bold text-text-primary">₹{selectedUser.revenue.toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Subscription Plan</label>
                  <select 
                    className="input w-full h-11 text-sm font-semibold uppercase"
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value)}
                  >
                    <option value="TRIAL">Trial (100 apps / 30 days)</option>
                    <option value="FREE">Free (5 apps / month)</option>
                    <option value="PRO">Pro (Unlimited)</option>
                    <option value="POWER">Power (Enterprise)</option>
                  </select>
                </div>

                <div className="pt-2">
                  <button 
                    onClick={async () => {
                      setUpdatingPlan(true);
                      try {
                        await API.put(`/admin/users/${selectedUser.id}/plan`, { plan: selectedPlan });
                        const usersRes = await API.get('/admin/users');
                        setUsers(usersRes.data);
                        setSelectedUser(null);
                      } catch (err) {
                        console.error(err);
                        alert("Failed to update user plan");
                      } finally {
                        setUpdatingPlan(false);
                      }
                    }}
                    disabled={updatingPlan || selectedPlan === selectedUser.plan}
                    className="btn-primary w-full h-11 flex items-center justify-center gap-2 font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    {updatingPlan ? 'Updating...' : 'Confirm Update'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

