import { useState, useEffect } from 'react';
import { ShieldCheck, AlertCircle, ExternalLink, Trash2, ArrowRight } from 'lucide-react';
import API from '@/services/api';

interface ScraperFailure {
  id: number;
  source: string;
  job_page: string;
  reason: string;
  created_at: string;
}

export default function ScraperFailuresPage() {
  const [failures, setFailures] = useState<ScraperFailure[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [applyLinks, setApplyLinks] = useState<{ [key: number]: string }>({});
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  useEffect(() => {
    fetchFailures();
  }, []);

  const fetchFailures = async () => {
    try {
      setIsLoading(true);
      const res = await API.get(`/admin/scraper-failures`);
      setFailures(res.data);
    } catch (error) {
      console.error("Error fetching failures:", error);
      window.alert("Failed to load scraper failures");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolve = async (id: number) => {
    const link = applyLinks[id];
    if (!link || !link.startsWith('http')) {
      window.alert("Please enter a valid HTTP/HTTPS apply link");
      return;
    }

    try {
      setResolvingId(id);
      const res = await API.post(`/admin/scraper-failures/${id}/resolve`, {
        actual_apply_link: link
      });
      
      if (res.data.status === 'skipped_duplicate') {
        window.alert("Link already exists in system. Failure removed.");
      } else {
        window.alert("Successfully resolved and dispatched!");
      }
      
      setFailures(f => f.filter(failure => failure.id !== id));
      
      const newLinks = { ...applyLinks };
      delete newLinks[id];
      setApplyLinks(newLinks);
      
    } catch (error) {
      console.error("Error resolving failure:", error);
      window.alert("Failed to resolve failure");
    } finally {
      setResolvingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to ignore this failure? It will be deleted permanently.")) return;
    
    try {
      setResolvingId(id);
      await API.delete(`/admin/scraper-failures/${id}`);
      window.alert("Failure ignored successfully");
      setFailures(f => f.filter(failure => failure.id !== id));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (error) {
      console.error("Error deleting failure:", error);
      window.alert("Failed to delete failure");
    } finally {
      setResolvingId(null);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.size} selected failures?`)) return;

    try {
      setIsDeletingBulk(true);
      await API.post(`/admin/scraper-failures/bulk-delete`, {
        failure_ids: Array.from(selectedIds)
      });
      setFailures(f => f.filter(failure => !selectedIds.has(failure.id)));
      setSelectedIds(new Set());
      window.alert("Selected failures deleted successfully");
    } catch (error) {
      console.error("Error deleting selected failures:", error);
      window.alert("Failed to delete selected failures");
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm("Are you sure you want to delete ALL failures? This cannot be undone.")) return;

    try {
      setIsDeletingBulk(true);
      await API.delete(`/admin/scraper-failures`);
      setFailures([]);
      setSelectedIds(new Set());
      window.alert("All failures deleted successfully");
    } catch (error) {
      console.error("Error deleting all failures:", error);
      window.alert("Failed to delete all failures");
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === failures.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(failures.map(f => f.id)));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleLinkChange = (id: number, val: string) => {
    setApplyLinks(prev => ({
      ...prev,
      [id]: val
    }));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-2 flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-primary" />
            Scraper Failures
          </h1>
          <p className="text-text-muted">
            Review articles where the scraper failed to find an apply link. Manually enter the correct link to dispatch it.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.size > 0 && (
            <button
              onClick={handleDeleteSelected}
              disabled={isDeletingBulk}
              className="bg-danger/10 text-danger hover:bg-danger/20 px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              {isDeletingBulk ? "Deleting..." : `Delete Selected (${selectedIds.size})`}
            </button>
          )}
          {failures.length > 0 && (
            <button
              onClick={handleDeleteAll}
              disabled={isDeletingBulk}
              className="bg-danger/10 text-danger hover:bg-danger/20 px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Delete All
            </button>
          )}
          <div className="bg-bg-secondary px-4 py-2 rounded-xl border border-border flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-warning" />
            <span className="font-semibold text-text-primary">{failures.length}</span>
            <span className="text-sm text-text-muted">Pending Failures</span>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-text-muted">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            Loading failures...
          </div>
        ) : failures.length === 0 ? (
          <div className="p-16 text-center text-text-muted flex flex-col items-center">
            <ShieldCheck className="w-16 h-16 text-success opacity-50 mb-4" />
            <p className="text-lg font-medium text-text-primary">System is healthy!</p>
            <p>There are currently no scraper failures pending resolution.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-bg-secondary border-b border-border text-sm font-medium text-text-muted">
                  <th className="px-6 py-4 w-12">
                    <input
                      type="checkbox"
                      checked={failures.length > 0 && selectedIds.size === failures.length}
                      onChange={toggleSelectAll}
                      className="rounded border-border text-primary focus:ring-primary bg-surface cursor-pointer"
                    />
                  </th>
                  <th className="px-6 py-4">Source</th>
                  <th className="px-6 py-4">Article URL</th>
                  <th className="px-6 py-4">Reason</th>
                  <th className="px-6 py-4 w-[400px]">Manual Resolution</th>
                </tr>
              </thead>
              <tbody>
                {failures.map(failure => (
                  <tr key={failure.id} className="border-b border-border last:border-0 hover:bg-bg-secondary/50 transition-colors">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(failure.id)}
                        onChange={() => toggleSelect(failure.id)}
                        className="rounded border-border text-primary focus:ring-primary bg-surface cursor-pointer"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 capitalize">
                        {failure.source}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-text-muted font-mono break-all max-w-[300px] bg-bg-secondary px-2 py-1 rounded">
                          {failure.job_page}
                        </span>
                        <a 
                          href={failure.job_page} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:text-primary-dark font-medium flex items-center gap-1.5 transition-colors group text-sm w-fit"
                          title="Open in new tab"
                        >
                          Open Link <ExternalLink className="w-3.5 h-3.5 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform" />
                        </a>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-warning text-sm font-medium">
                        <AlertCircle className="w-4 h-4" />
                        {failure.reason}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          placeholder="Paste actual apply link..."
                          value={applyLinks[failure.id] || ''}
                          onChange={(e) => handleLinkChange(failure.id, e.target.value)}
                          className="flex-1 bg-bg-secondary border border-border text-text-primary text-sm rounded-lg px-3 py-2 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                        />
                        <button
                          onClick={() => handleResolve(failure.id)}
                          disabled={resolvingId === failure.id || !applyLinks[failure.id]}
                          className="bg-primary hover:bg-primary-dark text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                        >
                          {resolvingId === failure.id ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <ArrowRight className="w-4 h-4" />
                          )}
                          Resolve
                        </button>
                        <button
                          onClick={() => handleDelete(failure.id)}
                          disabled={resolvingId === failure.id}
                          className="p-2 text-text-muted hover:text-danger hover:bg-danger-light rounded-lg transition-colors"
                          title="Ignore Failure"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

