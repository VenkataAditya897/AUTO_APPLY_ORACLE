import { 
  Send, Settings, Power, Trash2, Plus, 
  Activity, Play, Square, UserCheck, Hash
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

interface MobileTelegramProps {
  status: any;
  channels: any[];
  newChannel: string;
  setNewChannel: (val: string) => void;
  handleAddChannel: () => void;
  handleRemoveChannel: (name: string) => void;
  handleStart: () => void;
  handleStop: () => void;
  navigate: (path: string) => void;
}

export default function MobileTelegram({
  status, channels, newChannel, setNewChannel, handleAddChannel,
  handleRemoveChannel, handleStart, handleStop, navigate
}: MobileTelegramProps) {
  const displayStatus = status || { isConnected: false, isListening: false, phone: '' };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4 bg-white shadow-sm border border-border flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 bg-bg-secondary text-primary rounded-xl flex items-center justify-center border border-border">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className={cn("w-2 h-2 rounded-full", displayStatus.isConnected ? "bg-success shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-text-placeholder")} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-0.5">Status</p>
            <h4 className="font-bold text-text-primary text-sm">{displayStatus.isConnected ? "Connected" : "Disconnected"}</h4>
          </div>
        </div>
        
        <div className="card p-4 bg-white shadow-sm border border-border flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 bg-bg-secondary text-indigo-600 rounded-xl flex items-center justify-center border border-border">
              <Activity className="w-4 h-4" />
            </div>
            <div className={cn("w-2 h-2 rounded-full", displayStatus.isListening ? "bg-primary animate-pulse shadow-[0_0_8px_rgba(0,102,255,0.5)]" : "bg-text-placeholder")} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-0.5">Bot</p>
            <h4 className="font-bold text-text-primary text-sm">{displayStatus.isListening ? "Running" : "Paused"}</h4>
          </div>
        </div>
      </div>

      <div className="card p-4 bg-white border border-border shadow-sm flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-bold text-text-primary">Bot Controls</h3>
          <p className="text-xs text-text-muted">Start or pause auto-apply bot.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={handleStart}
            disabled={displayStatus.isListening}
            className={cn(
              "h-12 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all",
              displayStatus.isListening ? "bg-bg-secondary text-text-placeholder cursor-not-allowed border border-border" : "btn-primary"
            )}
          >
            <Play className="w-4 h-4 fill-current" /> Start
          </button>
          <button 
            onClick={handleStop}
            disabled={!displayStatus.isListening}
            className={cn(
              "h-12 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all border shadow-sm",
              !displayStatus.isListening ? "bg-bg-secondary border-border text-text-placeholder cursor-not-allowed" : "bg-white border-border text-text-primary hover:bg-bg-secondary"
            )}
          >
            <Square className="w-4 h-4 fill-current" /> Stop
          </button>
        </div>
      </div>

      <div className="card bg-white border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border bg-bg-secondary/50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-text-primary text-sm uppercase">Channels</h3>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{channels.length} Active</p>
          </div>
          <button 
            onClick={() => navigate('/settings#telegram')}
            className="w-10 h-10 bg-white border border-border text-text-placeholder rounded-xl flex items-center justify-center shadow-sm"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-bg-secondary/30 border-b border-border">
          <div className="relative flex items-center">
            <span className="absolute left-3 text-text-placeholder font-bold text-sm">@</span>
            <input 
              type="text" 
              className="input pl-8 h-12 w-full text-xs font-semibold uppercase rounded-xl" 
              placeholder="channel_handle"
              value={newChannel}
              onChange={e => setNewChannel(e.target.value)}
            />
            <button 
              onClick={handleAddChannel}
              className="absolute right-1.5 w-9 h-9 rounded-lg bg-text-primary text-white flex items-center justify-center shadow-md active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" strokeWidth={3} />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[300px] p-2 space-y-2">
          {channels.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 opacity-40">
              <Send className="w-10 h-10 mb-2" />
              <p className="text-xs font-bold uppercase tracking-widest text-text-muted">No channels</p>
            </div>
          ) : (
            channels.map((channel) => (
              <div key={channel.id} className="flex items-center justify-between p-3 bg-white border border-border rounded-xl shadow-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-text-primary flex items-center justify-center text-white shrink-0">
                    <span className="font-bold text-sm uppercase">{channel.name[0]}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-text-primary truncate uppercase tracking-tight">{channel.name}</p>
                    <p className="text-[10px] text-text-muted font-semibold truncate uppercase tracking-wider">@{channel.telegramId}</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleRemoveChannel(channel.name)}
                  className="p-2 text-text-placeholder hover:text-error transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
