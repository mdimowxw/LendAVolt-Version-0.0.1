import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Github,
  Instagram,
  Mail,
  X,
} from 'lucide-react';
import { SUPPORT_CONTACTS } from '../lib/theme';

interface SupportContactsModalProps {
  onClose: () => void;
}

export function SupportContactsModal({ onClose }: SupportContactsModalProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_CONTACTS.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard API may be unavailable on older WebViews
    }
  };

  const githubUrl = SUPPORT_CONTACTS.githubUsername
    ? `https://github.com/${SUPPORT_CONTACTS.githubUsername}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Support Contacts"
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0E1310] border border-[#DCE3DD] dark:border-[#1E2721] p-6 pb-safe space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0E1511] dark:text-[#ECF1ED]">
              Support Contacts
            </h2>
            <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] mt-0.5">
              Reach out for help, bug reports, or feedback about LendAVolt.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support contacts"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#5A6B60] dark:text-[#8E9F93] hover:bg-[#EDF2EE] dark:hover:bg-[#19211C] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {/* GitHub */}
          {githubUrl ? (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl bg-[#F4F7F5] dark:bg-[#131A16] border border-[#DCE3DD] dark:border-[#202B24] p-4 hover:border-[#22C55E] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] dark:bg-[#1A241E] text-[#0E1511] dark:text-[#ECF1ED] flex items-center justify-center shrink-0">
                  <Github className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">GitHub</p>
                  <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                    {SUPPORT_CONTACTS.githubUsername}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#6B7D71] shrink-0" />
            </a>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F4F7F5] dark:bg-[#131A16] border border-[#DCE3DD] dark:border-[#202B24] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] dark:bg-[#1A241E] text-[#0E1511] dark:text-[#ECF1ED] flex items-center justify-center shrink-0">
                  <Github className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">GitHub</p>
                  <p className="text-sm font-medium text-[#5A6B60] dark:text-[#8E9F93] truncate">
                    Username not added yet
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Instagram */}
          <a
            href={SUPPORT_CONTACTS.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 rounded-2xl bg-[#F4F7F5] dark:bg-[#131A16] border border-[#DCE3DD] dark:border-[#202B24] p-4 hover:border-[#22C55E] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                <Instagram className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">Instagram</p>
                <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                  @{SUPPORT_CONTACTS.instagramHandle}
                </p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-[#6B7D71] shrink-0" />
          </a>

          {/* Email */}
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F4F7F5] dark:bg-[#131A16] border border-[#DCE3DD] dark:border-[#202B24] p-4">
            <a
              href={`mailto:${SUPPORT_CONTACTS.email}`}
              className="flex items-center gap-3 min-w-0 flex-1"
            >
              <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">Email</p>
                <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                  {SUPPORT_CONTACTS.email}
                </p>
              </div>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              aria-label="Copy contact email"
              className="min-w-[38px] min-h-[38px] rounded-xl border border-[#CBD6CE] dark:border-[#26322A] flex items-center justify-center text-[#526458] dark:text-[#98A89D] hover:text-[#0E1511] dark:hover:text-[#ECF1ED] cursor-pointer shrink-0"
            >
              {copiedEmail ? (
                <Check className="w-4 h-4 text-[#22C55E]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#22C55E] text-[#051B0C] text-sm font-semibold hover:bg-[#1EA850] transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
