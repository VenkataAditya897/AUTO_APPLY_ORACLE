import { useState } from 'react';
import API from '@/services/api';

export default function AdminBroadcast() {
  const [updatingPlan, setUpdatingPlan] = useState(false);

  return (
    <div className="card p-6 bg-white border border-border shadow-sm max-w-3xl">
      <h3 className="text-lg font-bold text-text-primary uppercase tracking-tight mb-4">Manual Job Broadcaster</h3>
      <p className="text-xs text-text-muted font-medium mb-6">Paste raw job text exactly as received. The AI will extract details and dispatch the job to the selected users.</p>
      
      <form onSubmit={async (e) => {
        e.preventDefault();
        const form = e.target as HTMLFormElement;
        const text = (form.elements.namedItem('raw_text') as HTMLTextAreaElement).value;
        const target = (form.elements.namedItem('target') as HTMLSelectElement).value;
        
        if (!text.trim()) return alert('Please enter job text.');
        
        setUpdatingPlan(true);
        try {
          const res = await API.post('/admin/broadcast/', { raw_text: text, target: target });
          alert(res.data.message);
          form.reset();
        } catch (err: any) {
          console.error(err);
          alert(err.response?.data?.detail || 'Failed to broadcast job');
        } finally {
          setUpdatingPlan(false);
        }
      }}>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-2">Target Audience</label>
            <select name="target" className="input w-full h-11 text-sm font-semibold uppercase">
              <option value="ALL_ELIGIBLE">All Eligible Users (Trial, Pro, Power)</option>
              <option value="TRIAL">Trial Users Only</option>
              <option value="PRO">Pro Users Only</option>
              <option value="POWER">Power Users Only</option>
            </select>
          </div>
          
          <div>
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-2">Raw Job Data</label>
            <textarea 
              name="raw_text" 
              rows={8}
              placeholder="Paste the raw text containing emails, links, etc..."
              className="input w-full p-4 text-sm font-mono"
            ></textarea>
          </div>
          
          <button 
            type="submit" 
            disabled={updatingPlan}
            className="btn-primary w-full h-11 flex items-center justify-center gap-2 font-bold uppercase tracking-wider disabled:opacity-50"
          >
            {updatingPlan ? 'Broadcasting...' : 'Broadcast Job to Users'}
          </button>
        </div>
      </form>
    </div>
  );
}
