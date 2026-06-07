import { useState } from 'react';
import { Search, MoreHorizontal, X, User as UserIcon, MapPin, Phone, Github, Linkedin, Briefcase, Zap, AlertCircle, Key, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import API from '@/services/api';

export default function AdminUsers({ users, setUsers, stats }: { users: any[], setUsers: any, stats: any }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterGroq, setFilterGroq] = useState('ALL');

  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [updating, setUpdating] = useState(false);

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || (filterStatus === 'ACTIVE' && user.is_active) || (filterStatus === 'SUSPENDED' && !user.is_active);
    const matchesGroq = filterGroq === 'ALL' || (filterGroq === 'WITH_KEY' && user.has_groq_key) || (filterGroq === 'NO_KEY' && !user.has_groq_key);
    return matchesSearch && matchesStatus && matchesGroq;
  });

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-text-primary uppercase tracking-tight">Users</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input h-9 text-xs"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
          <select
            value={filterGroq}
            onChange={(e) => setFilterGroq(e.target.value)}
            className="input h-9 text-xs"
          >
            <option value="ALL">All Users</option>
            <option value="WITH_KEY">Has GROQ Key</option>
            <option value="NO_KEY">No GROQ Key</option>
          </select>
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input h-9 pl-9 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="card bg-white border border-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg-secondary border-b border-border">
                <th className="px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">User</th>
                <th className="px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Status</th>
                <th className="px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">GROQ Key</th>
                <th className="px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Bot</th>
                <th className="px-5 py-3 text-[10px] font-bold text-text-muted uppercase tracking-wider">Last Login</th>
                <th className="px-5 py-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-bg-secondary transition-colors group cursor-pointer" onClick={() => setSelectedUser(user)}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-text-primary text-white flex items-center justify-center font-bold text-[10px] shadow-sm group-hover:scale-105 transition-transform">
                        {user.name.split(' ').map((n: string) => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-text-primary tracking-tight">{user.name}</p>
                        <p className="text-[9px] font-semibold text-text-muted">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn(
                      "badge h-5 px-2.5 text-[9px] font-bold uppercase tracking-wider",
                      user.is_admin ? "bg-purple-100 text-purple-700 border-purple-200" : !user.is_active ? "badge-red" : "badge-green"
                    )}>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn(
                      "badge h-5 px-2.5 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 w-fit",
                      user.has_groq_key ? "badge-green" : "badge-gray"
                    )}>
                      <Key className="w-2.5 h-2.5" />
                      {user.has_groq_key ? "Configured" : "Not Set"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn(
                      "badge h-5 px-2.5 text-[9px] font-bold uppercase tracking-wider",
                      user.bot_status === 'ACTIVE' ? "badge-green" : "badge-gray"
                    )}>
                      {user.bot_status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[10px] font-semibold text-text-muted">
                    {user.last_login}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedUser(user); }}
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
            <p className="text-text-placeholder text-[10px] font-bold uppercase tracking-widest italic animate-pulse">No users found</p>
          </div>
        )}

        <div className="p-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 bg-bg-secondary/30">
          <p className="text-[9px] text-text-muted font-bold uppercase tracking-wider">Showing {filteredUsers.length} of {stats?.totalUsers || 0} users</p>
        </div>
      </div>

      {/* User Detail Drawer */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-[99999] flex justify-end bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-y-auto border-l border-border"
            >
              <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-border p-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shadow-sm">
                    {selectedUser.name.split(' ').map((n: string) => n[0]).join('')}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-text-primary tracking-tight">{selectedUser.name}</h3>
                    <p className="text-[10px] font-bold text-text-muted">{selectedUser.email}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedUser(null)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-bg-secondary text-text-muted hover:text-text-primary hover:bg-border transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-8 flex-1">
                {/* Usage Metrics */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-2"><Zap className="w-3.5 h-3.5" /> Usage</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-bg-secondary rounded-lg border border-border">
                      <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Status</p>
                      <p className={cn("text-xs font-bold", !selectedUser.is_active ? "text-danger" : "text-success")}>
                        {!selectedUser.is_active ? 'SUSPENDED' : selectedUser.status}
                      </p>
                    </div>
                    <div className="p-3 bg-bg-secondary rounded-lg border border-border">
                      <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">GROQ Key</p>
                      <p className={cn("text-xs font-bold flex items-center gap-1", selectedUser.has_groq_key ? "text-success" : "text-text-muted")}>
                        {selectedUser.has_groq_key ? <><CheckCircle2 className="w-3 h-3" /> Configured</> : <><Key className="w-3 h-3" /> Not Set</>}
                      </p>
                    </div>
                    <div className="p-3 bg-bg-secondary rounded-lg border border-border">
                      <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Last Login</p>
                      <p className="text-[10px] font-bold text-text-primary">{selectedUser.last_login}</p>
                    </div>
                    <div className="p-3 bg-bg-secondary rounded-lg border border-border">
                      <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Bot Status</p>
                      <p className="text-[10px] font-bold text-text-primary">{selectedUser.bot_status}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="card p-4 bg-bg-secondary border border-border shadow-none">
                      <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">Total Jobs</p>
                      <p className="text-2xl font-extrabold text-text-primary">{selectedUser.total_jobs}</p>
                    </div>
                    <div className="card p-4 bg-bg-secondary border border-border shadow-none">
                      <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">Emails Sent</p>
                      <p className="text-2xl font-extrabold text-success">{selectedUser.completed_jobs}</p>
                    </div>
                  </div>
                </div>

                {/* Profile Details */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-2"><UserIcon className="w-3.5 h-3.5" /> Profile</h4>
                  <div className="card bg-white border border-border shadow-sm divide-y divide-border">
                    <div className="p-3 flex items-center gap-3">
                      <Phone className="w-4 h-4 text-text-placeholder" />
                      <span className="text-xs font-semibold text-text-primary">{selectedUser.phone || 'Not provided'}</span>
                    </div>
                    <div className="p-3 flex items-center gap-3">
                      <MapPin className="w-4 h-4 text-text-placeholder" />
                      <span className="text-xs font-semibold text-text-primary">{selectedUser.location || 'Not provided'}</span>
                    </div>
                    {(selectedUser.linkedin || selectedUser.github) && (
                      <div className="p-3 flex gap-4">
                        {selectedUser.linkedin && (
                          <a href={selectedUser.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[10px] font-bold text-primary hover:underline uppercase tracking-wider">
                            <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                          </a>
                        )}
                        {selectedUser.github && (
                          <a href={selectedUser.github} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[10px] font-bold text-text-primary hover:underline uppercase tracking-wider">
                            <Github className="w-3.5 h-3.5" /> GitHub
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Skills */}
                {selectedUser.skills && selectedUser.skills.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-2"><Briefcase className="w-3.5 h-3.5" /> Skills</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedUser.skills.map((s: string) => (
                        <span key={s} className="badge badge-gray px-2 py-1 text-[9px]">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Admin Controls */}
                <div className="space-y-4 pt-4 border-t border-border">
                  <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-2"><AlertCircle className="w-3.5 h-3.5 text-danger" /> Admin Controls</h4>

                  <button
                    onClick={async () => {
                      if (!window.confirm(`Are you sure you want to ${selectedUser.is_active ? 'suspend' : 'activate'} this account?`)) return;
                      setUpdating(true);
                      try {
                        await API.put(`/admin/users/${selectedUser.id}/status`, { is_active: !selectedUser.is_active });
                        const usersRes = await API.get('/admin/users');
                        setUsers(usersRes.data);
                        setSelectedUser(null);
                      } catch (err) {
                        console.error(err);
                        alert("Failed to update user status");
                      } finally {
                        setUpdating(false);
                      }
                    }}
                    disabled={updating || selectedUser.is_admin}
                    className={cn(
                      "w-full h-11 flex items-center justify-center gap-2 font-bold uppercase tracking-wider disabled:opacity-50 rounded-xl text-[10px]",
                      selectedUser.is_active ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200"
                    )}
                  >
                    {selectedUser.is_active ? 'Suspend Account' : 'Activate Account'}
                  </button>

                  {/* Danger Zone */}
                  <div className="pt-4 border-t border-red-100">
                    <button
                      onClick={async () => {
                        if (!window.confirm(`DANGER: Permanently delete all data for ${selectedUser.name}? This cannot be undone.`)) return;
                        setUpdating(true);
                        try {
                          await API.delete(`/admin/users/${selectedUser.id}`);
                          const usersRes = await API.get('/admin/users');
                          setUsers(usersRes.data);
                          setSelectedUser(null);
                          alert("User data deleted.");
                        } catch (err: any) {
                          console.error(err);
                          alert(err.response?.data?.detail || "Failed to delete user");
                        } finally {
                          setUpdating(false);
                        }
                      }}
                      disabled={updating || selectedUser.is_admin}
                      className="w-full h-11 flex items-center justify-center gap-2 font-bold uppercase tracking-wider disabled:opacity-50 rounded-xl text-[10px] bg-red-600 text-white hover:bg-red-700 shadow-md shadow-red-500/20"
                    >
                      Permanently Delete User
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
