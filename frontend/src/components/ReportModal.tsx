import React, { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface ReportModalProps {
  targetType: 'user' | 'opportunity';
  targetId: string;
  targetName: string;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  targetType,
  targetId,
  targetName,
  onClose,
}) => {
  const [reason, setReason] = useState('Suspicious or fake casting call');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await apiRequest('/reports', {
        method: 'POST',
        body: JSON.stringify({ targetType, targetId, reason, details }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:items-center">
      <div className="my-auto max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-charcoal p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-400">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="font-semibold text-white">Report {targetType === 'user' ? 'Profile' : 'Casting Call'}</h3>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {done ? (
          <div className="space-y-4 py-2 text-sm text-zinc-300">
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-300">
              Thank you. Your report on <strong>{targetName}</strong> has been logged for our Trust
              &amp; Safety team.
            </p>
            <button onClick={onClose} className="gold-button w-full rounded-xl py-2.5 text-sm">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-zinc-400">
              Reporting: <span className="font-semibold text-white">{targetName}</span>
            </p>
            {error && <p className="text-xs text-red-400">{error}</p>}

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-white"
              >
                <option>Suspicious or fake casting call</option>
                <option>Asking talent for upfront registration fee</option>
                <option>Impersonation or stolen portfolio</option>
                <option>Harassment or inappropriate messages</option>
                <option>Spam or misleading details</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Additional Details</label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe what happened..."
                className="w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-black hover:bg-amber-400 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
