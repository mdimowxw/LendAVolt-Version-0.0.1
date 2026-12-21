import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, KeyRound, RefreshCw, Trash2, X } from 'lucide-react';

interface DeleteAccountModalProps {
  email?: string | null;
  hasPasswordProvider: boolean;
  hasGoogleProvider: boolean;
  onClose: () => void;
  onConfirmDelete: (password?: string) => Promise<void>;
}

function generateSixDigitCode(): string {
  const bytes = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return String(100000 + (bytes[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function DeleteAccountModal({
  email,
  hasPasswordProvider,
  hasGoogleProvider,
  onClose,
  onConfirmDelete,
}: DeleteAccountModalProps) {
  const [verificationCode, setVerificationCode] = useState<string>(() => generateSixDigitCode());
  const [enteredCode, setEnteredCode] = useState('');
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, deleting]);

  const cleanEntered = enteredCode.replace(/\D/g, '').slice(0, 6);
  const codeMatches = cleanEntered === verificationCode;

  const handleRefreshCode = () => {
    setVerificationCode(generateSixDigitCode());
    setEnteredCode('');
    setErrorMsg('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!codeMatches) {
      setErrorMsg('The verification code does not match. Please enter the 6 digits shown above.');
      return;
    }

    if (hasPasswordProvider && !password) {
      setErrorMsg('Please enter your current password to confirm account deletion.');
      return;
    }

    setDeleting(true);
    try {
      await onConfirmDelete(hasPasswordProvider ? password : undefined);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to delete your account right now. Please try again.',
      );
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
      onClick={() => {
        if (!deleting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0F1411] border border-red-500/30 p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="delete-account-title"
                className="text-lg font-bold text-[#0E1511] dark:text-[#ECF1ED]"
              >
                Delete account
              </h2>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] truncate">
                {email || 'This action cannot be undone'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            aria-label="Close"
            className="w-9 h-9 rounded-xl bg-[#EDF2EE] dark:bg-[#17201B] text-[#526458] dark:text-[#98A89D] flex items-center justify-center hover:text-[#0E1511] dark:hover:text-[#ECF1ED] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#4C5E52] dark:text-[#A4B3A9] leading-relaxed">
          This permanently deletes your LendAVolt profile, private settings, and sign-in account. You will be returned to the sign-in screen right after.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* In-app 6-digit verification code */}
          <div className="rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#222C25] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#5A6B60] dark:text-[#8E9F93] inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-red-500" />
                Confirmation code
              </span>
              <button
                type="button"
                onClick={handleRefreshCode}
                disabled={deleting}
                className="text-[11px] font-medium text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1 hover:underline cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3 h-3" />
                New code
              </button>
            </div>
            <div
              className="w-full rounded-xl bg-white dark:bg-[#0B0F0D] border border-[#D4DDD6] dark:border-[#242F27] py-2.5 text-center font-mono text-2xl font-bold tracking-[0.35em] text-[#0E1511] dark:text-[#ECF1ED] select-all"
              aria-live="polite"
            >
              {verificationCode}
            </div>
            <p className="text-[11px] text-[#64756A] dark:text-[#7E9084] leading-relaxed">
              Type this 6-digit verification code below to confirm permanent deletion.
            </p>
          </div>

          <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
            <span>Enter 6-digit verification code</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoComplete="one-time-code"
              value={enteredCode}
              onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-full min-h-[46px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-center font-mono text-base tracking-[0.3em] text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-red-500"
            />
          </label>

          {hasPasswordProvider && (
            <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Current password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Confirm your password"
                className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-red-500"
              />
            </label>
          )}

          {!hasPasswordProvider && hasGoogleProvider && (
            <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93] bg-[#F4F7F5] dark:bg-[#141B17] rounded-xl px-3.5 py-2.5 leading-relaxed">
              For security, Google may ask you to confirm your sign-in right after you tap delete.
            </p>
          )}

          {errorMsg && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="flex-1 min-h-[46px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#4C5E52] dark:text-[#A4B3A9] text-sm font-medium hover:bg-[#F2F6F3] dark:hover:bg-[#17201B] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleting || !codeMatches || (hasPasswordProvider && !password)}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? 'Deleting...' : 'Delete permanently'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
