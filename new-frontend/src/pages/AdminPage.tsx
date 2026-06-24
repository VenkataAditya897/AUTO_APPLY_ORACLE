import { useState, useEffect } from 'react';
import { ShieldCheck, UserPlus, FileText } from 'lucide-react';
import API from '@/services/api';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import AdminOverview from '@/components/admin/AdminOverview';
import AdminUsers from '@/components/admin/AdminUsers';
import AdminBroadcast from '@/components/admin/AdminBroadcast';
import AdminLogs from '@/components/admin/AdminLogs';
import { useWebSocket } from '@/context/WebSocketContext';

export default function AdminPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [logs, setLogs] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'broadcast' | 'logs'>('overview');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, usersRes, feedbackRes, logsRes] = await Promise.all([
          API.get('/admin/stats'), 
          API.get('/admin/users'),
          API.get('/feedback/'),
          API.get('/admin/logs')
        ]);
        
        setStats(statsRes.data);
        setUsers(usersRes.data);
        setFeedbacks(feedbackRes.data);
        setLogs(logsRes.data);
      } catch (error) {
        console.error('Failed to fetch admin data', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Real-time update trigger
  const { lastUpdate } = useWebSocket();
  useEffect(() => {
    if (lastUpdate) {
      API.get('/feedback/').then(res => setFeedbacks(res.data)).catch(console.error);
    }
  }, [lastUpdate]);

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
            <FileText className="w-3.5 h-3.5" /> Export Logs
          </button>
          <button className="btn-primary h-10 px-5 text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
            <UserPlus className="w-3.5 h-3.5" /> Inject Admin
          </button>
        </div>
      </header>

      {/* Modern Tabs */}
      <div className="flex flex-nowrap overflow-x-auto whitespace-nowrap border-b border-border mb-6 pb-1 no-scrollbar">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'users', label: 'Identity Registry' },
          { id: 'broadcast', label: 'Job Broadcaster' },
          { id: 'logs', label: 'Health & Feedback' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "px-6 py-3 text-[11px] font-bold uppercase tracking-widest border-b-2 transition-colors flex items-center gap-2",
              activeTab === tab.id ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text-primary hover:bg-bg-secondary"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="min-h-[500px]">
        {activeTab === 'overview' && <AdminOverview stats={stats} />}
        {activeTab === 'users' && <AdminUsers users={users} setUsers={setUsers} stats={stats} />}
        {activeTab === 'broadcast' && <AdminBroadcast />}
        {activeTab === 'logs' && <AdminLogs logs={logs} feedbacks={feedbacks} setFeedbacks={setFeedbacks} />}
      </div>
    </div>
  );
}


