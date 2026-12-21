import { useEffect, useState, type FormEvent } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  MessageSquare,
  Send,
  Star,
  StopCircle,
  Wifi,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { MEETUP_GUIDE_IMAGE } from '../data/communityHosts';
import type { UsbSafetyStatus } from '../lib/nativeBattery';
import { formatRelativeTime, sanitizeText, VALIDATION_LIMITS } from '../lib/validation';
import type { ChatNote, PowerSession } from '../types/models';
import { UsbSafetyCard } from './UsbSafetyCard';

interface SessionPanelProps {
  session: PowerSession;
  currentUid: string;
  currentName: string;
  usbSafety?: UsbSafetyStatus | null;
  onRefreshUsbSafety?: () => Promise<void>;
  onClose: () => void;
  onUpdateProgress: (session: PowerSession, providerPct: number, requesterPct: number) => Promise<void>;
  onEndSession: (session: PowerSession, reason: 'completed' | 'stopped_threshold') => Promise<void>;
  onReportIssue: (session: PowerSession, issue: string) => Promise<void>;
  onSubmitReview: (session: PowerSession, rating: number, comment: string) => Promise<void>;
  alreadyReviewed: boolean;
}

export function SessionPanel({
  session,
  currentUid,
  currentName,
  usbSafety = null,
  onRefreshUsbSafety,
  onClose,
  onUpdateProgress,
  onEndSession,
  onReportIssue,
  onSubmitReview,
  alreadyReviewed,
}: SessionPanelProps) {
  const [messages, setMessages] = useState<ChatNote[]>([]);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);
  const [issueText, setIssueText] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [guideImgErr, setGuideImgErr] = useState(false);
  const [actionError, setActionError] = useState('');

  const isActive = session.status === 'active';
  const hitThreshold = session.currentProviderPct <= session.minPreservePct;
  const partnerName =
    session.requesterId === currentUid ? session.providerName : session.requesterName;

  useEffect(() => {
    const path = `sessions/${session.id}/messages`;
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'asc'),
      limit(60),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatNote[] = snap.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<ChatNote, 'id'>),
        }));
        setMessages(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [session.id]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(msgText, VALIDATION_LIMITS.messageMax);
    if (!cleaned) return;
    setSending(true);
    setActionError('');
    const path = `sessions/${session.id}/messages`;
    try {
      await addDoc(collection(db, path), {
        sessionId: session.id,
        senderId: currentUid,
        senderName: sanitizeText(currentName, VALIDATION_LIMITS.displayNameMax) || 'LendAVolt User',
        text: cleaned,
        createdAt: serverTimestamp(),
      });
      setMsgText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const handleStepCharge = async () => {
    const nextProvider = Math.max(0, session.currentProviderPct - 5);
    const nextRequester = Math.min(100, session.currentRequesterPct + 5);
    setActionError('');
    try {
      await onUpdateProgress(session, nextProvider, nextRequester);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update session.');
    }
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(issueText, VALIDATION_LIMITS.issueMax);
    if (!cleaned) return;
    try {
      await onReportIssue(session, cleaned);
      setShowReport(false);
      setIssueText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to report issue.');
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    setActionError('');
    try {
      await onSubmitReview(
        session,
        rating,
        sanitizeText(reviewComment, VALIDATION_LIMITS.commentMax),
      );
      setReviewComment('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save feedback.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Charging session"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-t-3xl lg:rounded-3xl bg-white dark:bg-[#0E1310] border border-[#D4DDD6] dark:border-[#1E2721] flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E3EAE4] dark:border-[#1A221D]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED] truncate">
              Session with {partnerName}
            </h2>
            <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
              {session.method === 'wireless' ? 'Reverse wireless' : 'Wired USB-C PD'} ·{' '}
              {session.targetSpeed} speed · {session.status.replace('_', ' ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#5A6B60] dark:text-[#8E9F93] hover:bg-[#EDF2EE] dark:hover:bg-[#19211C] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body split: monitor + live chat */}
        <div className="flex-1 overflow-y-auto grid lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E3EAE4] dark:divide-[#1A221D]">
          {/* Left column: Charge monitor & connection instructions */}
          <div className="p-5 space-y-5">
            {hitThreshold && isActive && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Minimum battery threshold reached ({session.minPreservePct}%)</p>
                  <p>
                    If your Android hardware does not stop reverse charging automatically, disconnect the cable or turn off Battery Share now.
                  </p>
                </div>
              </div>
            )}

            {isActive && (session.method === 'wired' || (usbSafety && usbSafety.riskLevel !== 'safe')) && (
              <UsbSafetyCard
                usbSafety={usbSafety}
                onRefresh={onRefreshUsbSafety}
                compact={!usbSafety || usbSafety.riskLevel === 'safe'}
              />
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-4">
                <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90]">
                  {session.providerName} (Provider)
                </p>
                <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                  {session.currentProviderPct}%
                </p>
                <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90] mt-1 tabular-nums">
                  Preserve floor: {session.minPreservePct}%
                </p>
              </div>
              <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-4">
                <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90]">
                  {session.requesterName} (Receiving)
                </p>
                <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
                  {session.currentRequesterPct}%
                </p>
                <p className="text-[11px] text-[#5B6D61] dark:text-[#8A9C90] mt-1 tabular-nums">
                  Started at: {session.startRequesterPct}%
                </p>
              </div>
            </div>

            {/* Connection guide photo */}
            <div className="rounded-2xl overflow-hidden border border-[#DCE3DD] dark:border-[#1E2721]">
              {!guideImgErr ? (
                <img
                  src={MEETUP_GUIDE_IMAGE}
                  alt="Two phones connected with a braided USB-C cable"
                  referrerPolicy="no-referrer"
                  onError={() => setGuideImgErr(true)}
                  className="w-full h-36 object-cover"
                />
              ) : (
                <div className="w-full h-24 bg-[#141B17] flex items-center justify-center text-[#22C55E]">
                  {session.method === 'wireless' ? <Wifi className="w-6 h-6" /> : <Cable className="w-6 h-6" />}
                </div>
              )}
              <div className="p-3.5 text-xs text-[#4C5E52] dark:text-[#96A89C] leading-relaxed space-y-1">
                <p className="font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                  {session.method === 'wireless'
                    ? 'How to connect wirelessly'
                    : 'How to connect via USB-C'}
                </p>
                <p>
                  {session.method === 'wireless'
                    ? 'On Android, open Quick Settings → Battery Share (or Wireless PowerShare). Place both phones back-to-back with thick cases removed.'
                    : 'Plug both devices in with a USB-C PD cable. Open the USB notification on Android and select "Charge connected device".'}
                </p>
              </div>
            </div>

            {actionError && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 rounded-xl px-3 py-2">
                {actionError}
              </p>
            )}

            {/* Controls */}
            {isActive ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleStepCharge}
                  className="w-full min-h-[44px] rounded-xl bg-[#EDF2EE] dark:bg-[#17201B] text-[#0E1511] dark:text-[#ECF1ED] text-xs font-semibold hover:bg-[#DFE8E1] dark:hover:bg-[#1E2A23] transition-colors cursor-pointer"
                >
                  Log +5% charge progress
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onEndSession(session, hitThreshold ? 'stopped_threshold' : 'completed')}
                    className="min-h-[44px] rounded-xl bg-[#22C55E] text-[#051B0C] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#1EA850] cursor-pointer"
                  >
                    <StopCircle className="w-4 h-4" />
                    End session
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReport((v) => !v)}
                    className="min-h-[44px] rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#5A6B60] dark:text-[#9AA99E] text-xs font-medium hover:text-red-500 hover:border-red-500/40 transition-colors cursor-pointer"
                  >
                    Report problem
                  </button>
                </div>

                {showReport && (
                  <form onSubmit={handleReportSubmit} className="space-y-2 pt-2">
                    <textarea
                      rows={2}
                      required
                      maxLength={VALIDATION_LIMITS.issueMax}
                      value={issueText}
                      onChange={(e) => setIssueText(e.target.value)}
                      placeholder="Describe the hardware or safety issue..."
                      className="w-full rounded-xl bg-white dark:bg-[#131915] border border-red-500/30 p-3 text-xs text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full min-h-[40px] rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                    >
                      Submit issue &amp; stop session
                    </button>
                  </form>
                )}
              </div>
            ) : alreadyReviewed ? (
              <div className="rounded-2xl bg-[#22C55E]/10 p-3.5 text-xs text-[#166534] dark:text-[#86EFAC] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Feedback submitted. Thank you for helping keep LendAVolt trusted.
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-3 pt-2 border-t border-[#E3EAE4] dark:border-[#1A221D]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                    Rate {partnerName} (1–5 stars)
                  </h3>
                  <span className="text-xs font-mono font-semibold tabular-nums text-amber-500">
                    {rating} / 5
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} out of 5`}
                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center bg-[#F2F6F3] dark:bg-[#141B17] cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          value <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-[#96A59B]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  maxLength={VALIDATION_LIMITS.commentMax}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Optional feedback on reliability, meetup spot, or cable speed..."
                  className="w-full rounded-xl bg-white dark:bg-[#131915] border border-[#CFD9D1] dark:border-[#242F27] p-3 text-xs text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full min-h-[44px] rounded-xl bg-[#22C55E] text-[#051B0C] text-xs font-semibold hover:bg-[#1EA850] cursor-pointer disabled:opacity-60"
                >
                  {submittingReview ? 'Saving feedback...' : 'Submit trust feedback'}
                </button>
              </form>
            )}
          </div>

          {/* Right column: Live In-App Chat */}
          <div className="flex flex-col min-h-[340px] max-h-[520px] lg:max-h-none">
            <div className="px-5 py-3 border-b border-[#E3EAE4] dark:border-[#1A221D] flex items-center gap-2 text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
              <MessageSquare className="w-4 h-4 text-[#22C55E]" />
              Meetup messages
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.length === 0 ? (
                <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] text-center py-8">
                  Coordinate a safe, well-lit public meetup spot here. Exact addresses stay private.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUid;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          mine
                            ? 'bg-[#22C55E] text-[#051B0C] font-medium'
                            : 'bg-[#EEF2EF] dark:bg-[#17201B] text-[#0E1511] dark:text-[#ECF1ED]'
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="mt-1 text-[10px] text-[#6B7C71] dark:text-[#7E9084]">
                        {mine ? 'You' : m.senderName} · {formatRelativeTime(m.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="p-3.5 pb-safe border-t border-[#E3EAE4] dark:border-[#1A221D] flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.messageMax}
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Write a meetup update..."
                className="flex-1 min-h-[44px] rounded-xl bg-[#F2F6F3] dark:bg-[#141B17] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] placeholder:text-[#7C8E82] focus:outline-none focus:ring-1 focus:ring-[#22C55E]"
              />
              <button
                type="submit"
                disabled={sending || !msgText.trim()}
                aria-label="Send message"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#22C55E] text-[#051B0C] flex items-center justify-center hover:bg-[#1EA850] disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
