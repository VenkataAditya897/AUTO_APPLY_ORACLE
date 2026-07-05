import { useState, useEffect } from 'react';
import { 
  Send, 
  Settings, 
  Power, 
  Trash2, 
  Plus, 
  AlertCircle,
  Hash,
  Activity,
  LogOut,
  ChevronRight,
  ShieldAlert,
  Play,
  Square,
  RefreshCcw,
  UserCheck
} from 'lucide-react';
import API from '@/services/api';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/context/AuthContext';
import { useWebSocket } from '@/context/WebSocketContext';
import { useNavigate } from 'react-router-dom';
import { isMobileApp } from '@/mobile/utils/platform';
import MobileTelegram from '@/mobile/pages/MobileTelegram';

interface Channel {
  id: string;
  name: string;
  telegramId: string;
}

export default function TelegramPage() {
  const { user } = useAuth();
  const { lastUpdate } = useWebSocket();
  const navigate = useNavigate();
  const [status, setStatus] = useState<any>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [newChannel, setNewChannel] = useState('');
  const [error, setError] = useState('');
  const [showAuthWarning, setShowAuthWarning] = useState(false);
  
  const fetchStatus = async () => {
    setLoading(true);
    try {
      const response = await API.get('/telegram/status');
      setStatus({
        isConnected: response.data.connected,
        isListening: response.data.running,
        phone: response.data.phone
      });
      const chResponse = await API.get('/telegram/channels');
      setChannels(chResponse.data.map((ch: string) => ({ id: ch, name: ch, telegramId: ch })));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.isTelegramConnected) {
      fetchStatus();
    } else {
      setLoading(false);
    }
  }, [user, lastUpdate]);

  const handleStart = async () => {
    if (!user?.isTelegramConnected) {
      setShowAuthWarning(true);
      setTimeout(() => navigate('/settings#telegram'), 2500);
      return;
    }
    API.post('/telegram/start').then(fetchStatus);
  };
  const handleStop = async () => API.post('/telegram/stop').then(fetchStatus);

  const handleAddChannel = async () => {
    if (!newChannel.trim()) return;
    try {
      await API.post(`/telegram/add-channel?channel=${encodeURIComponent(newChannel.trim())}`);
      setNewChannel('');
      fetchStatus();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to add channel.");
      console.error(err);
    }
  };

  const handleRemoveChannel = async (channelName: string) => {
    try {      fetchStatus();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && user?.isTelegramConnected) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  const displayStatus = status || { isConnected: false, isListening: false, phone: '' };

  return (
    <div className="space-y-6 animate-fade-in pb-8 relative">
      <AnimatePresence>
        {showAuthWarning && (
          <motion.div 
            initial={{ opacity: 0, y: -50, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -50, x: "-50%" }}
            className="fixed top-8 left-1/2 z-[99999] p-5 bg-red-600 text-white rounded-2xl shadow-[0_20px_40px_rgba(220,38,38,0.4)] flex items-center justify-between min-w-[320px] max-w-[90vw] border border-red-500"
          >
            <div className="flex items-center gap-3">
              <Send className="w-6 h-6 flex-shrink-0 text-white" />
              <span className="text-sm font-bold text-white tracking-wide">Action Required: Please connect Telegram to enable the auto-apply bot. Redirecting...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary tracking-tight">Telegram Job Alerts</h1>
          <p className="text-xs text-text-muted mt-1 font-medium">Connect your Telegram account to automatically fetch and apply to jobs from your favorite channels.</p>
        </div>
        <button 
          onClick={fetchStatus}
          className={cn("p-2 bg-white text-text-muted hover:text-primary hover:bg-primary/10 border border-border shadow-sm rounded-lg transition-colors cursor-pointer self-start sm:self-auto", isMobileApp() && "hidden")}
          title="Refresh Data"
        >
          <RefreshCcw className={cn("w-4 h-4", loading && "animate-spin text-primary")} />
        </button>
      </header>

      {isMobileApp() ? (
        <MobileTelegram 
          status={status}
          channels={channels}
          newChannel={newChannel}
          setNewChannel={setNewChannel}
          handleAddChannel={handleAddChannel}
          handleRemoveChannel={handleRemoveChannel}
          handleStart={handleStart}
          handleStop={handleStop}
          navigate={navigate}
        />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="card p-5 bg-white shadow-sm border border-border group">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 bg-bg-secondary text-primary rounded-xl flex items-center justify-center border border-border group-hover:scale-110 transition-transform"><UserCheck className="w-4 h-4" /></div>
                  <div className={cn("w-2.5 h-2.5 rounded-full", displayStatus.isConnected ? "bg-success shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-text-placeholder")} />
                </div>
                <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Account Status</p>
                <h4 className="font-bold text-text-primary text-sm">{displayStatus.isConnected ? "Connected" : "Disconnected"}</h4>
              </div>
              
              <div className="card p-5 bg-white shadow-sm border border-border group">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 bg-bg-secondary text-indigo-600 rounded-xl flex items-center justify-center border border-border group-hover:scale-110 transition-transform"><Activity className="w-4 h-4" /></div>
                  <div className={cn("w-2.5 h-2.5 rounded-full", displayStatus.isListening ? "bg-primary animate-pulse shadow-[0_0_8px_rgba(0,102,255,0.5)]" : "bg-text-placeholder")} />
                </div>
                <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Auto-Apply Bot</p>
                <h4 className="font-bold text-text-primary text-sm">{displayStatus.isListening ? "Running" : "Paused"}</h4>
              </div>
  
              <div className="card p-5 bg-white shadow-sm border border-border group">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 bg-bg-secondary text-amber-600 rounded-xl flex items-center justify-center border border-border group-hover:scale-110 transition-transform"><Hash className="w-4 h-4" /></div>
                  <span className="badge badge-indigo-soft px-1.5 py-0.5 text-[8px] font-bold">LIVE</span>
                </div>
                <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-1">Channels Added</p>
                <h4 className="font-bold text-text-primary text-sm">{channels.length} Channels</h4>
              </div>
            </div>
  
            <div className="card p-5 bg-white border border-border shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h3 className="text-lg font-bold text-text-primary">Bot Controls</h3>
                  <p className="text-xs text-text-muted font-medium">Start or pause the auto-apply bot for your Telegram channels.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleStart}
                    disabled={displayStatus.isListening}
                    className={cn(
                      "h-10 px-5 rounded-lg font-bold text-[10px] uppercase tracking-wider flex items-center gap-2 transition-all",
                      displayStatus.isListening ? "bg-bg-secondary text-text-placeholder cursor-not-allowed border border-border" : "btn-primary"
                    )}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Start Bot
                  </button>
                  <button 
                    onClick={handleStop}
                    disabled={!displayStatus.isListening}
                    className={cn(
                      "h-10 px-5 rounded-lg font-bold text-[10px] uppercase tracking-wider flex items-center gap-2 transition-all border border-border shadow-sm",
                      !displayStatus.isListening ? "bg-bg-secondary text-text-placeholder cursor-not-allowed" : "bg-white text-text-primary hover:bg-bg-secondary"
                    )}
                  >
                    <Square className="w-3 h-3 fill-current" /> Stop Bot
                  </button>
                </div>
              </div>
            </div>
          </div>
  
          <div className="lg:col-span-1 space-y-4">
            <div className="card h-full flex flex-col bg-white border border-border shadow-sm overflow-hidden min-h-[400px]">
              <div className="p-5 border-b border-border bg-bg-secondary/50 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-text-primary text-sm uppercase">Monitored Channels</h3>
                  <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">{channels.length} Active Channels</p>
                </div>
                <button 
                  onClick={() => navigate('/settings#telegram')}
                  className="w-8 h-8 bg-white border border-border text-text-placeholder rounded-lg flex items-center justify-center hover:text-text-primary hover:border-text-primary transition-all shadow-sm"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
  
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {channels.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center py-8 opacity-20 grayscale">
                    <Send className="w-10 h-10 mb-2" />
                    <p className="text-[10px] font-bold uppercase tracking-widest">No channels added</p>
                  </div>
                ) : (
                  channels.map((channel) => (
                    <div key={channel.id} className="flex items-center justify-between p-3 bg-white border border-border rounded-lg group hover:border-primary/30 hover:bg-bg-secondary transition-all shadow-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-text-primary flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform">
                          <span className="font-bold text-xs uppercase">{channel.name[0]}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-text-primary truncate uppercase tracking-tight">{channel.name}</p>
                          <p className="text-[9px] text-text-muted font-semibold truncate uppercase tracking-wider">@{channel.telegramId}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleRemoveChannel(channel.name)}
                        className="p-1.5 text-text-placeholder opacity-0 group-hover:opacity-100 hover:text-error transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
  
              <div className="p-5 bg-bg-secondary/30 border-t border-border">
                <label className="text-[9px] font-bold text-text-muted uppercase tracking-wider mb-2 block px-1">Add New Channel</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-placeholder font-bold text-sm">@</span>
                  <input 
                    type="text" 
                    className="input pl-7 h-10 text-xs font-semibold uppercase italic" 
                    placeholder="channel_handle"
                    value={newChannel}
                    onChange={e => setNewChannel(e.target.value)}
                  />
                  <button 
                    onClick={handleAddChannel}
                    className="absolute right-1 top-1 w-8 h-8 rounded-lg bg-text-primary text-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
                  >
                    <Plus className="w-4 h-4" strokeWidth={3} />
                  </button>
                </div>
              </div>
            </div>
  
            <button 
              onClick={() => navigate('/settings#telegram')}
              className="w-full flex items-center justify-center gap-2 py-3 text-[10px] font-bold text-text-muted uppercase tracking-widest hover:text-primary transition-all hover:bg-bg-secondary rounded-xl border border-transparent hover:border-border"
            >
              <Settings className="w-3.5 h-3.5" /> Telegram Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
