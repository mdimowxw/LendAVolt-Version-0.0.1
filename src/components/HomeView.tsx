import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  Cable,
  Clock,
  ShieldCheck,
  Wifi,
  Zap,
} from 'lucide-react';
import { BatteryRing } from './BatteryRing';
import {
  calculateEstimatedMinutes,
  calculateShareableMah,
  getTrustLabel,
} from '../lib/deviceBattery';
import type {
  MemberProfile,
  PowerRequest,
  PowerSession,
  PowerSpeed,
} from '../types/models';

interface HomeViewProps {
  profile: MemberProfile;
  batterySupported: boolean;
  isChargingDevice: boolean;
  activeSession: PowerSession | null;
  pendingIncomingCount: number;
  nearbyAvailableCount: number;
  onUpdatePrefs: (patch: Partial<MemberProfile>) => Promise<void>;
  onOpenNearby: () => void;
  onOpenRequests: () => void;
  onOpenActiveSession: () => void;
}

export function HomeView({
  profile,
  batterySupported,
  isChargingDevice,
  activeSession,
  pendingIncomingCount,
  nearbyAvailableCount,
  onUpdatePrefs,
  onOpenNearby,
  onOpenRequests,
  onOpenActiveSession,
}: HomeViewProps) {
  const [draftCurrent, setDraftCurrent] = useState(profile.currentBatteryPct);
  const [draftShareUntil, setDraftShareUntil] = useState(profile.shareUntilPct);
  const [draftMinPreserve, setDraftMinPreserve] = useState(profile.minPreservePct);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftCurrent(profile.currentBatteryPct);
    setDraftShareUntil(profile.shareUntilPct);
    setDraftMinPreserve(profile.minPreservePct);
  }, [profile.currentBatteryPct, profile.shareUntilPct, profile.minPreservePct]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const schedulePrefUpdate = (patch: Partial<MemberProfile>) => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void onUpdatePrefs(patch);
    }, 650);
  };

  const shareablePct = Math.max(0, draftCurrent - draftShareUntil);
  const estimatedMin = calculateEstimatedMinutes(
    draftCurrent,
    draftShareUntil,
    profile.preferredSpeed,
  );
  const shareableMah = calculateShareableMah(
    draftCurrent,
    draftShareUntil,
  );

  const trustLabel = getTrustLabel(profile.trustScore, profile.reviewCount);

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting & single primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
            Hi, {profile.displayName.split(' ')[0]}
          </h1>
          <p className="text-sm text-[#56685C] dark:text-[#93A498]">
            {nearbyAvailableCount} helpers available nearby · {trustLabel}
            {profile.reviewCount > 0 ? ` (${profile.trustScore.toFixed(1)}/5)` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNearby}
          className="min-h-[46px] px-5 rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#1EA850] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          Find battery nearby
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Active session alert bar when live */}
      {activeSession && (
        <button
          type="button"
          onClick={onOpenActiveSession}
          className="w-full text-left rounded-2xl bg-[#102618] border border-[#22C55E]/40 p-4 flex items-center justify-between gap-4 hover:bg-[#14301E] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#22C55E] text-[#051B0C] flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#ECF1ED] truncate">
                Active charging session
              </p>
              <p className="text-xs text-[#9CD9AE] font-mono tabular-nums truncate">
                Provider {activeSession.currentProviderPct}% · Receiving {activeSession.currentRequesterPct}%
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#4ADE80] shrink-0">Open</span>
        </button>
      )}

      {/* Pending requests quick notice */}
      {pendingIncomingCount > 0 && (
        <button
          type="button"
          onClick={onOpenRequests}
          className="w-full text-left rounded-2xl bg-amber-500/10 border border-amber-500/25 px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-amber-500/15 transition-colors"
        >
          <span className="text-xs font-medium text-amber-800 dark:text-amber-200">
            You have {pendingIncomingCount} pending charging {pendingIncomingCount === 1 ? 'request' : 'requests'} waiting for review.
          </span>
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 shrink-0">
            Review
          </span>
        </button>
      )}

      {/* Main 2-column grid on desktop */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Battery Overview Card */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                Your battery
              </h2>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] mt-0.5">
                {batterySupported
                  ? 'Live reading from Android device'
                  : 'Manual estimate (browser API unavailable)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void onUpdatePrefs({ availableForSharing: !profile.availableForSharing })
              }
              aria-pressed={profile.availableForSharing}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                profile.availableForSharing
                  ? 'bg-[#22C55E] text-[#051B0C]'
                  : 'bg-[#E9EFEA] dark:bg-[#19221C] text-[#4C5E52] dark:text-[#9AA99E]'
              }`}
            >
              {profile.availableForSharing ? 'Sharing On' : 'Sharing Off'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            <BatteryRing
              percentage={draftCurrent}
              preserveThreshold={draftMinPreserve}
              isCharging={isChargingDevice}
              available={profile.availableForSharing}
            />
            <div className="w-full space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#E7EDE8] dark:border-[#1A221D] pb-2">
                <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">Available to share</span>
                <span className="font-mono font-semibold tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
                  {shareablePct}%
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#E7EDE8] dark:border-[#1A221D] pb-2">
                <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">Est. capacity</span>
                <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                  ~{shareableMah} mAh
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Est. duration
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                  {estimatedMin} min
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E7EDE8] dark:border-[#1A221D] text-xs text-[#5A6B60] dark:text-[#8E9F93]">
            <span className="inline-flex items-center gap-1.5">
              <Cable className="w-3.5 h-3.5 text-[#22C55E]" />
              {profile.supportsUsbCPd ? 'USB-C PD ready' : 'Wired limited'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-[#22C55E]" />
              {profile.supportsReverseWireless ? 'Wireless Share' : 'No reverse Qi'}
            </span>
          </div>
        </section>

        {/* Sharing Customization Card */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
              Power sharing thresholds
            </h2>
            <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
              Set the battery level you are willing to share down to. LendAVolt alerts you when your threshold is reached.
            </p>
          </div>

          <div className="space-y-5">
            {!batterySupported && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="cur-batt-slider" className="font-medium text-[#3C4D42] dark:text-[#B5C4B9]">
                    Current battery level
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                    {draftCurrent}%
                  </span>
                </div>
                <input
                  id="cur-batt-slider"
                  type="range"
                  min={5}
                  max={100}
                  value={draftCurrent}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDraftCurrent(val);
                    schedulePrefUpdate({ currentBatteryPct: val });
                  }}
                  className="volt-slider w-full bg-[#DCE4DD] dark:bg-[#1E2822]"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="share-until-slider" className="font-medium text-[#3C4D42] dark:text-[#B5C4B9]">
                  Share down to
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
                  {draftShareUntil}%
                </span>
              </div>
              <input
                id="share-until-slider"
                type="range"
                min={20}
                max={90}
                value={draftShareUntil}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  const nextPreserve = Math.min(draftMinPreserve, val);
                  setDraftShareUntil(val);
                  setDraftMinPreserve(nextPreserve);
                  schedulePrefUpdate({
                    shareUntilPct: val,
                    minPreservePct: nextPreserve,
                  });
                }}
                className="volt-slider w-full bg-[#DCE4DD] dark:bg-[#1E2822]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="preserve-slider" className="font-medium text-[#3C4D42] dark:text-[#B5C4B9]">
                  Minimum battery to preserve
                </label>
                <span className="font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                  {draftMinPreserve}%
                </span>
              </div>
              <input
                id="preserve-slider"
                type="range"
                min={10}
                max={85}
                value={draftMinPreserve}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraftMinPreserve(val);
                  schedulePrefUpdate({ minPreservePct: val });
                }}
                className="volt-slider w-full bg-[#DCE4DD] dark:bg-[#1E2822]"
              />
            </div>

            {/* Preferred speed segmented control */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#3C4D42] dark:text-[#B5C4B9]">
                Preferred charging speed
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EEF2EF] dark:bg-[#151C18]">
                {(['eco', 'standard', 'fast'] as PowerSpeed[]).map((spd) => {
                  const active = profile.preferredSpeed === spd;
                  const meta =
                    spd === 'eco' ? 'Eco · Low heat' : spd === 'standard' ? 'Standard' : 'Fast PD';
                  return (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => void onUpdatePrefs({ preferredSpeed: spd })}
                      className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap px-2 ${
                        active
                          ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C] shadow-sm'
                          : 'text-[#526458] dark:text-[#93A498] hover:text-[#0E1511] dark:hover:text-[#ECF1ED]'
                      }`}
                    >
                      {meta}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#64756A] dark:text-[#7E9084] leading-relaxed">
                Actual wattage is bounded by both phones&apos; hardware and cable capability. On devices that cannot auto-cutoff power, LendAVolt alerts you to disconnect at {profile.minPreservePct}%.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Hardware feasibility & Android compatibility strip */}
      <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-5 grid sm:grid-cols-3 gap-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E7EDE8] dark:divide-[#1A221D]">
        <div className="space-y-1 sm:pr-4">
          <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
            <Cable className="w-4 h-4 text-[#22C55E]" />
            Wired USB-C PD
          </p>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
            Fastest cross-platform method between Android and iPhone 15+ using a USB-C cable.
          </p>
        </div>
        <div className="pt-4 sm:pt-0 sm:px-4 space-y-1">
          <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
            <BatteryCharging className="w-4 h-4 text-[#22C55E]" />
            Reverse wireless
          </p>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
            Supported on select Android phones (Pixel, Galaxy S). iPhones generally receive only.
          </p>
        </div>
        <div className="pt-4 sm:pt-0 sm:pl-4 space-y-1">
          <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
            Privacy &amp; safety
          </p>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
            Meet in public spaces. Exact addresses are never shared; use session chat to coordinate.
          </p>
        </div>
      </section>
    </div>
  );
}

export type { PowerRequest };
