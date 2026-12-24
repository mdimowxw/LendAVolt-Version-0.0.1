import { useState } from 'react';
import { Cable, Check, Play, Wifi, X } from 'lucide-react';
import { AvatarImage } from './AvatarImage';
import { useI18n } from '../lib/I18nContext';
import { formatRelativeTime } from '../lib/validation';
import type { PowerRequest } from '../types/models';

interface RequestsViewProps {
  requests: PowerRequest[];
  currentUid: string;
  onAccept: (req: PowerRequest) => Promise<void>;
  onDecline: (req: PowerRequest) => Promise<void>;
  onCancel: (req: PowerRequest) => Promise<void>;
  onStartSession: (req: PowerRequest) => Promise<void>;
}

export function RequestsView({
  requests,
  currentUid,
  onAccept,
  onDecline,
  onCancel,
  onStartSession,
}: RequestsViewProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [busyId, setBusyId] = useState<string | null>(null);

  const incoming = requests.filter((r) => r.providerId === currentUid);
  const outgoing = requests.filter((r) => r.requesterId === currentUid);
  const activeList = tab === 'incoming' ? incoming : outgoing;

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
            {t.requestsTitle}
          </h1>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] mt-0.5">
            {t.requestsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E8EEE9] dark:bg-[#151C18] w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setTab('incoming')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'incoming'
                ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C]'
                : 'text-[#526458] dark:text-[#93A498]'
            }`}
          >
            {t.incoming} ({incoming.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('outgoing')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'outgoing'
                ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C]'
                : 'text-[#526458] dark:text-[#93A498]'
            }`}
          >
            {t.outgoing} ({outgoing.length})
          </button>
        </div>
      </div>

      {activeList.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
            {tab === 'incoming' ? t.noIncoming : t.noOutgoing}
          </p>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] max-w-sm mx-auto">
            {tab === 'incoming'
              ? 'When nearby LendAVolt members request spare battery from you, they appear here in real time.'
              : 'Open Nearby to find a compatible helper and send a charging request.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeList.map((req) => {
            const isIncoming = req.providerId === currentUid;
            const counterpartName = isIncoming ? req.requesterName : req.providerName;
            const counterpartPhoto = isIncoming ? req.requesterPhoto : req.providerPhoto;
            const counterpartDevice = isIncoming ? req.requesterDevice : req.providerDevice;
            const busy = busyId === req.id;

            return (
              <div
                key={req.id}
                className="rounded-2xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarImage src={counterpartPhoto} name={counterpartName} sizeClass="w-11 h-11" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                        {counterpartName}
                        {req.isSampleHost ? ' (Sample)' : ''}
                      </p>
                      <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] inline-flex items-center gap-1.5 flex-wrap">
                        {req.method === 'wireless' ? (
                          <Wifi className="w-3.5 h-3.5 text-[#22C55E]" />
                        ) : (
                          <Cable className="w-3.5 h-3.5 text-[#22C55E]" />
                        )}
                        <span>{req.method === 'wireless' ? 'Wireless' : 'USB-C PD'}</span>
                        <span>·</span>
                        <span className="tabular-nums">{req.requestedMinutes} min</span>
                        <span>·</span>
                        <span className="tabular-nums">Target {req.targetPct}%</span>
                        <span>·</span>
                        <span>{counterpartDevice}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold capitalize text-[#0E1511] dark:text-[#ECF1ED]">
                      {req.status.replace('_', ' ')}
                    </p>
                    <p className="text-[11px] text-[#64756A] dark:text-[#7E9084]">
                      {formatRelativeTime(req.createdAt)}
                    </p>
                  </div>
                </div>

                {req.meetupNote && (
                  <p className="text-xs text-[#4C5E52] dark:text-[#96A89C] leading-relaxed">
                    {req.meetupNote}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {req.status === 'pending' && (isIncoming || req.isSampleHost) && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(req.id, () => onAccept(req))}
                        className="min-h-[42px] px-4 rounded-xl bg-[#22C55E] text-[#051B0C] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#1EA850] cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-4 h-4" />
                        {req.isSampleHost ? 'Simulate accept' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(req.id, () => onDecline(req))}
                        className="min-h-[42px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#526458] dark:text-[#9AA99E] text-xs font-medium inline-flex items-center gap-1.5 hover:text-red-500 cursor-pointer disabled:opacity-60"
                      >
                        <X className="w-4 h-4" />
                        Decline
                      </button>
                    </>
                  )}

                  {req.status === 'pending' && !isIncoming && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(req.id, () => onCancel(req))}
                      className="min-h-[42px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#526458] dark:text-[#9AA99E] text-xs font-medium hover:text-red-500 cursor-pointer disabled:opacity-60"
                    >
                      Cancel request
                    </button>
                  )}

                  {req.status === 'accepted' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(req.id, () => onStartSession(req))}
                        className="min-h-[42px] px-4 rounded-xl bg-[#22C55E] text-[#051B0C] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#1EA850] cursor-pointer disabled:opacity-60"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start charging session
                      </button>
                      {!isIncoming && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void runAction(req.id, () => onCancel(req))}
                          className="min-h-[42px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#526458] dark:text-[#9AA99E] text-xs font-medium cursor-pointer disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
