import { MessageSquare } from 'lucide-react';

export default function AdminLogs({ feedbacks, logs }: { feedbacks: any[], logs: any }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5 bg-white border border-border shadow-sm">
          <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">Queue Status</h4>
          <p className="text-2xl font-extrabold text-indigo-600">{logs?.queueLength >= 0 ? logs?.queueLength : 'Offline'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card bg-white border border-border shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border bg-bg-secondary/30">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-tight">Recent Broadcasts</h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto max-h-96 space-y-3">
            {logs?.recentBroadcasts?.length === 0 ? (
              <p className="text-xs text-text-placeholder italic">No recent broadcasts</p>
            ) : (
              logs?.recentBroadcasts?.map((b: any) => (
                <div key={b.id} className="p-3 bg-bg-secondary rounded-lg border border-border">
                  <p className="text-[10px] text-text-muted font-bold mb-1">{new Date(b.created_at).toLocaleString()}</p>
                  <p className="text-xs text-text-primary">{b.text}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card bg-white border border-border shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border bg-bg-secondary/30">
            <h3 className="text-sm font-bold text-error uppercase tracking-tight">Failed Jobs & Processes</h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto max-h-96 space-y-3">
            {logs?.failedJobs?.length === 0 ? (
              <p className="text-xs text-text-placeholder italic">No failures recorded</p>
            ) : (
              logs?.failedJobs?.map((j: any) => (
                <div key={j.id} className="p-3 bg-red-50 rounded-lg border border-red-100">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider">Job ID: {j.id} | User: {j.user_id}</p>
                    <p className="text-[10px] text-red-400 font-bold">{new Date(j.created_at).toLocaleString()}</p>
                  </div>
                  <p className="text-xs font-semibold text-red-700 font-mono break-words">{j.error}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card bg-white border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border bg-bg-secondary/30">
          <h3 className="text-sm font-bold text-text-primary uppercase tracking-tight">User Feedback Stream</h3>
        </div>
        <div className="p-4 space-y-4">
          {feedbacks.length === 0 ? (
            <div className="p-8 text-center bg-bg-secondary border border-dashed border-border rounded-xl">
              <MessageSquare className="w-8 h-8 text-text-placeholder mx-auto mb-3 opacity-50" />
              <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider">No feedback yet</h3>
            </div>
          ) : (
            <div className="grid gap-4">
              {feedbacks.map((fb) => (
                <div key={fb.id} className="card p-4 bg-white border border-border shadow-sm">
                  <div className="flex items-center gap-2 mb-2 text-text-muted text-[10px] font-bold uppercase tracking-wider">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Anonymous User</span>
                    <span className="opacity-30">•</span>
                    <span>{new Date(fb.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-text-primary text-sm font-medium whitespace-pre-wrap">{fb.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
