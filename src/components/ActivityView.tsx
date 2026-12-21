import { Cable, ChevronRight, Star, Wifi } from 'lucide-react';
import { formatRelativeTime } from '../lib/validation';
import type { PowerSession } from '../types/models';

interface ActivityViewProps {
  sessions: PowerSession[];
  currentUid: string;
  reviewedSessionIds: string[];
  onOpenSession: (session: PowerSession) => void;
}

export function ActivityView({
  sessions,
  currentUid,
  reviewedSessionIds,
  onOpenSession,
}: ActivityViewProps) {
  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
          Activity
        </h1>
        <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] mt-0.5">
          Session history, meetup messages, and post-session feedback
        </p>
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
            No charging sessions yet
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
