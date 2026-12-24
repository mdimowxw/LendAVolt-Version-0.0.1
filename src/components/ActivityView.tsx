import { Award, Cable, ChevronRight, Lock, Star, Wifi, Zap } from 'lucide-react';
import { computeHelperStats } from '../lib/badges';
import { useI18n } from '../lib/I18nContext';
import { formatRelativeTime } from '../lib/validation';
import type { MemberProfile, PowerSession, TrustFeedback } from '../types/models';

interface ActivityViewProps {
  sessions: PowerSession[];
  currentUid: string;
  reviewedSessionIds: string[];
  profile?: MemberProfile;
  reviewsReceived?: TrustFeedback[];
  onOpenSession: (session: PowerSession) => void;
}

export function ActivityView({
  sessions,
  currentUid,
  reviewedSessionIds,
  profile,
  reviewsReceived = [],
  onOpenSession,
}: ActivityViewProps) {
  const { t } = useI18n();
  const stats = profile ? computeHelperStats(sessions, profile, reviewsReceived) : null;

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
          {t.activityTitle}
        </h1>
        <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] mt-0.5">
          {t.activitySubtitle}
        </p>
      </div>

      {stats && profile && (
        <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3">
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center justify-center gap-1">
                <Zap className="w-4 h-4 shrink-0" />
                {stats.totalMahShared.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">{t.mahShared}</p>
            </div>
            <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3">
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                {Math.max(profile.completedSessions, stats.sessionsShared + stats.sessionsReceived)}
              </p>
              <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">{t.sessionsLabel}</p>
            </div>
            <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3">
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center justify-center gap-1">
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
                {stats.unlockedCount}/{stats.badges.length}
              </p>
              <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">{t.badgesLabel}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {stats.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl p-3 border text-left space-y-1 ${
                  badge.unlocked
                    ? 'bg-[#EAF5EE] dark:bg-[#122118] border-[#22C55E]/35'
                    : 'bg-[#F6F8F6] dark:bg-[#131915] border-[#DCE3DD] dark:border-[#1F2922] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                    {badge.label}
                  </span>
                  {badge.unlocked ? (
                    <Award className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#4ADE80] shrink-0" />
                  ) : (
                    <Lock className="w-3 h-3 text-[#809286] shrink-0" />
                  )}
                </div>
                <p className="text-[10px] font-mono tabular-nums text-[#5A6B60] dark:text-[#8E9F93]">
                  {badge.progressLabel}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {sessions.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
            {t.noSessionsYet}
          </p>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] max-w-sm mx-auto">
            Once you accept a request and start a battery share, your live progress and chat history will be saved here.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] divide-y divide-[#E7EDE8] dark:divide-[#1A221D] overflow-hidden">
          {sessions.map((sess) => {
            const partner =
              sess.requesterId === currentUid ? sess.providerName : sess.requesterName;
            const roleLabel = sess.requesterId === currentUid ? 'Received from' : 'Shared with';
            const deltaPct = Math.max(0, sess.currentRequesterPct - sess.startRequesterPct);
            const isReviewed = reviewedSessionIds.includes(sess.id);

            return (
              <button
                key={sess.id}
                type="button"
                onClick={() => onOpenSession(sess)}
                className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#F4F8F5] dark:hover:bg-[#141B17] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF5EE] dark:bg-[#14231A] text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                    {sess.method === 'wireless' ? (
                      <Wifi className="w-5 h-5" />
                    ) : (
                      <Cable className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                      {roleLabel} {partner}
                    </p>
                    <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] tabular-nums">
                      {sess.status === 'active'
                        ? 'Live session'
                        : sess.status === 'stopped_threshold'
                          ? 'Stopped at threshold'
                          : sess.status === 'reported'
                            ? 'Issue reported'
                            : 'Completed'}{' '}
                      · +{deltaPct}% transferred · {formatRelativeTime(sess.updatedAt || sess.startedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {sess.status !== 'active' && !isReviewed && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      Rate
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#809286]" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
