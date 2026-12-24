import { useEffect, useState } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';
import { SUPPORT_CONTACTS } from '../lib/theme';

export type LegalTab = 'privacy' | 'terms';

interface LegalDocsModalProps {
  initialTab?: LegalTab;
  onClose: () => void;
}

export function LegalDocsModal({ initialTab = 'privacy', onClose }: LegalDocsModalProps) {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy and Terms"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0E1310] border border-[#DCE3DD] dark:border-[#1E2721] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-[#E3EAE4] dark:border-[#1A221D]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              {tab === 'privacy' ? <ShieldCheck className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                {tab === 'privacy' ? 'Privacy Policy' : 'Terms & Safety Rules'}
              </h2>
              <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                Last updated: December 2026 · LendAVolt
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#5A6B60] dark:text-[#8E9F93] hover:bg-[#EDF2EE] dark:hover:bg-[#19211C] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EDF2EE] dark:bg-[#151C18]">
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'privacy'
                  ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C] shadow-sm'
                  : 'text-[#526458] dark:text-[#93A498]'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setTab('terms')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'terms'
                  ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C] shadow-sm'
                  : 'text-[#526458] dark:text-[#93A498]'
              }`}
            >
              Terms &amp; Safety Rules
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs text-[#3C4D42] dark:text-[#B4C4B9] leading-relaxed">
          {tab === 'privacy' ? (
            <>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  1. Data we collect
                </h3>
                <p>
                  LendAVolt stores only what is needed to run community battery sharing: your verified email address (kept private), display name, username, optional resized profile photo, device model and battery preferences, approximate map area (only when you enable location), charging requests/sessions, meetup messages, reviews, and any bug reports you submit.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  2. How your data is protected
                </h3>
                <p>
                  Accounts, profiles, and messages are stored securely in Google Firebase (Authentication and Cloud Firestore). Exact GPS coordinates and email addresses are never shown to other members. Your blocked user list is strictly private to your account.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  3. Battery &amp; USB safety honesty
                </h3>
                <p>
                  Battery telemetry and USB Safety Shield readings are processed locally on your device. Android cannot scan another phone or cable&apos;s firmware for hidden malware—LendAVolt surfaces real OS USB transfer and debugging flags so you can keep charging safe.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  4. Account &amp; data deletion
                </h3>
                <p>
                  You can permanently delete your LendAVolt profile, private settings, and login at any time inside <strong>Account → Delete account</strong>. You can also request deletion or ask privacy questions by emailing{' '}
                  <a
                    href={`mailto:${SUPPORT_CONTACTS.email}`}
                    className="font-semibold text-[#16A34A] dark:text-[#4ADE80] underline"
                  >
                    {SUPPORT_CONTACTS.email}
                  </a>
                  .
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  5. Third-party services
                </h3>
                <p>
                  LendAVolt uses Google Firebase (sign-in and database) and Google Maps Platform (displaying approximate meetup areas). We do not sell your personal information to advertisers.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  1. Safe public meetups
                </h3>
                <p>
                  Always meet in well-lit, busy public places such as coffee shop entrances, libraries, malls, or campus plazas. Never share your home address, school schedule, or private personal information in meetup notes or chat.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  2. Community conduct
                </h3>
                <p>
                  Respect every member. Harassment, spam, misleading profiles, asking for money, or pressuring someone to enable USB file transfer or debugging is strictly prohibited. Use <strong>Block</strong> or <strong>Report problem</strong> at any time if something feels wrong.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  3. Hardware responsibility
                </h3>
                <p>
                  Phone-to-phone battery sharing depends on device hardware (USB-C PD or reverse wireless charging). Disconnect immediately if either device becomes unusually hot, shows unexpected USB data prompts, or reaches your preserve limit.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  4. Ratings &amp; honesty
                </h3>
                <p>
                  Leave fair, honest 1–5 star ratings after sessions. LendAVolt is a community-run project and is provided &ldquo;as is&rdquo; without warranties regarding third-party cables or devices.
                </p>
              </section>
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  5. Contact &amp; reporting
                </h3>
                <p>
                  To report abuse, bugs, or safety concerns outside the app, reach out via{' '}
                  <a
                    href={`mailto:${SUPPORT_CONTACTS.email}`}
                    className="font-semibold text-[#16A34A] dark:text-[#4ADE80] underline"
                  >
                    {SUPPORT_CONTACTS.email}
                  </a>
                  .
                </p>
              </section>
            </>
          )}
        </div>

        <div className="px-6 py-4 pb-safe border-t border-[#E3EAE4] dark:border-[#1A221D]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#22C55E] text-[#051B0C] text-sm font-semibold hover:bg-[#1EA850] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
