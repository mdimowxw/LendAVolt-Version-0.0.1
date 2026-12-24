import { useState, type FormEvent } from 'react';
import {
  Ban,
  BatteryCharging,
  Cable,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  Plug,
  ShieldCheck,
  Smartphone,
  Star,
  Wifi,
  X,
} from 'lucide-react';
import type { BugReportCategory, MemberProfile, ShareMethod, TrustFeedback } from '../types/models';
import { AvatarImage } from './AvatarImage';
import { estimateChargeEta } from '../lib/badges';
import { getTrustLabel } from '../lib/deviceBattery';
import { getGearLabel, sanitizeGearList } from '../lib/gear';
import { REPORT_REASONS, SAFE_MEETUP_PRESETS } from '../lib/safety';
import { SAMPLE_HOST_REVIEWS } from '../data/communityHosts';
import { VALIDATION_LIMITS } from '../lib/validation';

interface MemberDetailSheetProps {
  member: MemberProfile;
  currentUserProfile: MemberProfile;
  reviews: TrustFeedback[];
  isBlocked?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (uid: string) => void;
  onBlockUser?: (targetUid: string, displayName: string) => Promise<void>;
  onReportMember?: (payload: {
    category: BugReportCategory;
    description: string;
    deviceInfo: string;
  }) => Promise<void>;
  onClose: () => void;
  onSendRequest: (payload: {
    provider: MemberProfile;
    method: ShareMethod;
    requestedMinutes: number;
    targetPct: number;
    meetupNote: string;
  }) => Promise<void>;
}

export function MemberDetailSheet({
  member,
  currentUserProfile,
  reviews,
  isBlocked = false,
  isFavorite = false,
  onToggleFavorite,
  onBlockUser,
  onReportMember,
  onClose,
  onSendRequest,
}: MemberDetailSheetProps) {
  const canWireless = member.supportsReverseWireless;
  const [method, setMethod] = useState<ShareMethod>(canWireless ? 'wireless' : 'wired');
  const [requestedMinutes, setRequestedMinutes] = useState(15);
  const [targetPct, setTargetPct] = useState(
    Math.min(60, Math.max(20, currentUserProfile.currentBatteryPct + 20)),
  );
  const [meetupNote, setMeetupNote] = useState(
    'Hi! Running low on battery. Could we meet near a well-lit public entrance for a quick top-up?',
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportNote, setReportNote] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [blocking, setBlocking] = useState(false);

  const shareablePct = Math.max(0, member.currentBatteryPct - member.shareUntilPct);
  const sampleReviews = member.isSampleHost ? SAMPLE_HOST_REVIEWS[member.uid] || [] : [];
  const trustLabel = getTrustLabel(member.trustScore, member.reviewCount);
  const deltaToTarget = Math.max(5, targetPct - currentUserProfile.currentBatteryPct);
  const eta = estimateChargeEta(deltaToTarget, method, member.preferredSpeed);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await onSendRequest({
        provider: member,
        method,
        requestedMinutes,
        targetPct,
        meetupNote: meetupNote.trim(),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center lg:justify-end bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${member.displayName} profile`}
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full lg:max-w-lg lg:h-full max-h-[90vh] lg:max-h-full overflow-y-auto rounded-t-3xl lg:rounded-t-none lg:rounded-l-3xl bg-white dark:bg-[#0E1310] border-t lg:border-t-0 lg:border-l border-[#D6DFD8] dark:border-[#1E2721] flex flex-col">
        {/* Grab handle on mobile */}
        <div className="lg:hidden w-10 h-1 rounded-full bg-[#CBD5CD] dark:bg-[#2A352D] mx-auto mt-3 shrink-0" />

        {/* Sticky header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 bg-white/95 dark:bg-[#0E1310]/95 backdrop-blur-md border-b border-[#E3EAE4] dark:border-[#1A221D]">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarImage src={member.photoUrl} name={member.displayName} sizeClass="w-12 h-12" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                  {member.displayName}
                </h2>
                {member.isEmailVerified && (
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" aria-label="Verified account" />
                )}
              </div>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] truncate">
                @{member.username} · {member.distanceLabel || 'Nearby'}
                {member.isSampleHost ? ' · Sample host' : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onToggleFavorite && (
              <button
                type="button"
                aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                aria-pressed={isFavorite}
                onClick={() => onToggleFavorite(member.uid)}
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[#EDF2EE] dark:hover:bg-[#19211C] cursor-pointer"
              >
                <Star
                  className={`w-5 h-5 ${
                    isFavorite ? 'fill-amber-400 text-amber-400' : 'text-[#5A6B60] dark:text-[#8E9F93]'
                  }`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#5A6B60] dark:text-[#8E9F93] hover:bg-[#EDF2EE] dark:hover:bg-[#19211C] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 pb-safe space-y-6 flex-1">
          {/* Trust & reputation summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3.5">
              <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90]">Trust score</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED] flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {member.reviewCount > 0 ? member.trustScore.toFixed(1) : 'New'}
              </p>
              <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90] mt-0.5">{trustLabel}</p>
            </div>
            <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3.5">
              <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90]">Sessions</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                {member.completedSessions}
              </p>
              <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90] mt-0.5">
                {member.cancelledSessions} cancelled
              </p>
            </div>
            <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3.5">
              <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90]">Spare charge</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
                {member.showBatteryPct ? `${shareablePct}%` : 'Ask'}
              </p>
              <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90] mt-0.5">
                {member.showBatteryPct ? `From ${member.currentBatteryPct}%` : 'Hidden'}
              </p>
            </div>
          </div>

          {member.bio && (
            <p className="text-sm leading-relaxed text-[#3A4A40] dark:text-[#B4C2B8]">
              {member.bio}
            </p>
          )}

          {/* Device compatibility */}
          <div className="rounded-2xl border border-[#DCE3DD] dark:border-[#1E2721] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#22C55E]" />
                {member.showDeviceInfo ? member.deviceModel || 'Smartphone' : 'Compatible device'}
              </span>
              <span className="text-[#5A6B60] dark:text-[#8E9F93] font-normal">
                {member.osPlatform === 'ios' ? 'iOS' : 'Android'}
              </span>
            </div>
            <p className="text-xs text-[#54665A] dark:text-[#92A397] leading-relaxed">
              {member.supportsReverseWireless && member.supportsUsbCPd
                ? 'Supports both reverse wireless charging (back-to-back) and wired USB-C power delivery.'
                : member.supportsUsbCPd
                  ? 'Supports wired USB-C power delivery only. Bring or request a USB-C cable.'
                  : 'Compatibility confirmed after accepting request.'}
              {' '}
              {member.osPlatform === 'ios' &&
                'Note: iPhones cannot generally act as reverse wireless power banks via software.'}
            </p>
            {sanitizeGearList(member.offeredGear).length > 0 && (
              <div className="pt-2.5 border-t border-[#E3EAE4] dark:border-[#1A221D] space-y-1">
                <p className="text-[11px] font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
                  <Plug className="w-3.5 h-3.5 text-[#22C55E]" />
                  Spare gear available
                </p>
                <p className="text-xs text-[#15803D] dark:text-[#4ADE80]">
                  {sanitizeGearList(member.offeredGear).map(getGearLabel).join(' · ')}
                </p>
              </div>
            )}
          </div>

          {/* Send Request Form */}
          <form onSubmit={handleSubmit} className="space-y-4 pt-1 border-t border-[#E3EAE4] dark:border-[#1A221D]">
            <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED] pt-3">
              Request battery assistance
            </h3>

            {/* Method segmented control */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EDF2EE] dark:bg-[#151C18]">
              <button
                type="button"
                disabled={!canWireless}
                onClick={() => setMethod('wireless')}
                className={`min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  method === 'wireless'
                    ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C] shadow-sm'
                    : 'text-[#526458] dark:text-[#93A498]'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                Wireless
              </button>
              <button
                type="button"
                onClick={() => setMethod('wired')}
                className={`min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  method === 'wired'
                    ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C] shadow-sm'
                    : 'text-[#526458] dark:text-[#93A498]'
                }`}
              >
                <Cable className="w-3.5 h-3.5" />
                Wired USB-C
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
                <span>Duration (minutes)</span>
                <select
                  value={requestedMinutes}
                  onChange={(e) => setRequestedMinutes(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#131915] border border-[#CFD9D1] dark:border-[#242F27] px-3 text-sm text-[#0E1511] dark:text-[#ECF1ED] tabular-nums focus:outline-none focus:border-[#22C55E]"
                >
                  <option value={10}>10 min quick boost</option>
                  <option value={15}>15 min top-up</option>
                  <option value={25}>25 min session</option>
                  <option value={40}>40 min emergency</option>
                </select>
              </label>
              <label className="space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
                <span>Target battery (%)</span>
                <input
                  type="number"
                  min={10}
                  max={95}
                  value={targetPct}
                  onChange={(e) => setTargetPct(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#131915] border border-[#CFD9D1] dark:border-[#242F27] px-3 text-sm font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
                />
              </label>
            </div>

            <div className="rounded-xl bg-[#F2F6F3] dark:bg-[#141B17] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#54665A] dark:text-[#92A397]">
                <Clock className="w-3.5 h-3.5 text-[#22C55E]" />
                Estimated +{deltaToTarget}% ({method === 'wireless' ? 'wireless' : 'USB-C'})
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                {eta.etaLabel}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#54665A] dark:text-[#92A397] inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#22C55E]" />
                Preset safe meetup spots
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SAFE_MEETUP_PRESETS.map((spot) => (
                  <button
                    key={spot}
                    type="button"
                    onClick={() =>
                      setMeetupNote(`Hi! Could we meet near the ${spot.toLowerCase()} for a quick battery top-up?`)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#EDF2EE] dark:bg-[#151D18] text-[11px] font-medium text-[#3C4D42] dark:text-[#A4B3A9] border border-[#DCE3DD] dark:border-[#222C25] hover:border-[#22C55E] transition-colors cursor-pointer"
                  >
                    {spot}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Safe meetup note</span>
              <textarea
                rows={2}
                maxLength={VALIDATION_LIMITS.meetupNoteMax}
                value={meetupNote}
                onChange={(e) => setMeetupNote(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-[#131915] border border-[#CFD9D1] dark:border-[#242F27] p-3 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E] resize-none"
              />
            </label>

            {errorMsg && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !member.availableForSharing}
              className="w-full min-h-[48px] rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#1EA850] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              <BatteryCharging className="w-4 h-4" />
              {submitting ? 'Sending request...' : `Send charging request`}
            </button>
          </form>

          {/* Reviews */}
          <div className="space-y-3 pt-2 border-t border-[#E3EAE4] dark:border-[#1A221D]">
            <div className="flex items-center justify-between pt-2">
              <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                Community feedback
              </h3>
              <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
                {member.reportedIssues === 0 ? 'No issues reported' : `${member.reportedIssues} issue(s)`}
              </span>
            </div>

            {reviews.length === 0 && sampleReviews.length === 0 ? (
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
                No reviews yet. Complete a session to leave the first rating.
              </p>
            ) : (
              <div className="divide-y divide-[#E7EDE8] dark:divide-[#1A221D]">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                        {rev.reviewerName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-500">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {rev.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4C5E52] dark:text-[#96A89C] leading-relaxed">
                      {rev.comment || 'Smooth and safe battery share.'}
                    </p>
                  </div>
                ))}
                {sampleReviews.map((rev, idx) => (
                  <div key={idx} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                        {rev.reviewerName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-500">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {rev.rating.toFixed(1)} · {rev.dateLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#4C5E52] dark:text-[#96A89C] leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* Safety actions: Report & Block */}
          {(onBlockUser || onReportMember) && (
            <div className="pt-3 border-t border-[#E3EAE4] dark:border-[#1A221D] space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {onReportMember && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportSent(false);
                      setShowReportForm((v) => !v);
                    }}
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-xs font-medium text-[#526458] dark:text-[#9AA99E] hover:text-amber-600 hover:border-amber-500/40 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report member
                  </button>
                )}
                {onBlockUser && (
                  <button
                    type="button"
                    disabled={blocking || isBlocked}
                    onClick={async () => {
                      setBlocking(true);
                      try {
                        await onBlockUser(member.uid, member.displayName);
                        onClose();
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : 'Unable to block user.');
                      } finally {
                        setBlocking(false);
                      }
                    }}
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-red-500/30 bg-red-500/5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {isBlocked ? 'Blocked' : blocking ? 'Blocking...' : 'Block user'}
                  </button>
                )}
              </div>

              {reportSent && (
                <p className="text-xs text-[#166534] dark:text-[#86EFAC] bg-[#22C55E]/10 rounded-xl px-3 py-2">
                  Report submitted. Thank you for helping keep LendAVolt safe.
                </p>
              )}

              {showReportForm && onReportMember && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setErrorMsg('');
                    try {
                      await onReportMember({
                        category: 'safety',
                        description: `[Member: ${member.displayName} (@${member.username})] Reason: ${reportReason}. ${reportNote.trim() || 'No extra details.'}`,
                        deviceInfo: 'Member profile report',
                      });
                      setShowReportForm(false);
                      setReportNote('');
                      setReportSent(true);
                    } catch (err) {
                      setErrorMsg(err instanceof Error ? err.message : 'Unable to send report.');
                    }
                  }}
                  className="rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#222C25] p-3.5 space-y-2.5"
                >
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0F1411] border border-[#CFD9D1] dark:border-[#242F27] px-3 text-xs text-[#0E1511] dark:text-[#ECF1ED]"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    placeholder="Optional details..."
                    className="w-full rounded-xl bg-white dark:bg-[#0F1411] border border-[#CFD9D1] dark:border-[#242F27] p-2.5 text-xs text-[#0E1511] dark:text-[#ECF1ED] resize-none"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[38px] rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                  >
                    Submit safety report
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
