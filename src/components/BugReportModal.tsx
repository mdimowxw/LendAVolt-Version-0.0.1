import { useEffect, useState, type FormEvent } from 'react';
import { Bug, CheckCircle2, Send, X } from 'lucide-react';
import { BUG_REPORT_CATEGORIES } from '../lib/safety';
import type { BugReportCategory } from '../types/models';

interface BugReportModalProps {
  defaultDeviceInfo?: string;
  onClose: () => void;
  onSubmit: (payload: {
    category: BugReportCategory;
    description: string;
    deviceInfo: string;
  }) => Promise<void>;
}

export function BugReportModal({
  defaultDeviceInfo = '',
  onClose,
  onSubmit,
}: BugReportModalProps) {
  const [category, setCategory] = useState<BugReportCategory>('bug');
  const [description, setDescription] = useState('');
  const [deviceInfo, setDeviceInfo] = useState(defaultDeviceInfo);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = description.trim();
    if (cleaned.length < 5) {
      setErrorMsg('Please write at least a few words describing what happened.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await onSubmit({
        category,
        description: cleaned,
        deviceInfo: deviceInfo.trim(),
      });
      setSent(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Report a bug or feedback"
    >
      <div
        className="absolute inset-0"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0E1310] border border-[#DCE3DD] dark:border-[#1E2721] p-6 pb-safe space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              <Bug className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                Report a bug
              </h2>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
                Help us improve LendAVolt quickly
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close bug report"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#5A6B60] dark:text-[#8E9F93] hover:bg-[#EDF2EE] dark:hover:bg-[#19211C] cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sent ? (
          <div className="space-y-4 py-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                Report received!
              </p>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
                Thank you for helping make LendAVolt better and safer for everyone.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl bg-[#22C55E] text-[#051B0C] text-sm font-semibold hover:bg-[#1EA850] cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BugReportCategory)}
                className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
              >
                {BUG_REPORT_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>What happened?</span>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell us what you tapped and what went wrong (or your idea)..."
                className="w-full rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] p-3 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E] resize-none"
              />
            </label>

            <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Phone model (optional)</span>
              <input
                type="text"
                maxLength={120}
                value={deviceInfo}
                onChange={(e) => setDeviceInfo(e.target.value)}
                placeholder="e.g. Samsung Galaxy A05s · Android 15"
                className="w-full min-h-[42px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
              />
            </label>

            {errorMsg && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || description.trim().length < 5}
              className="w-full min-h-[46px] rounded-xl bg-[#22C55E] text-[#051B0C] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1EA850] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send report'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
