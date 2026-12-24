import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  Cable,
  Clock,
  Cpu,
  Flame,
  Plug,
  ShieldCheck,
  Wifi,
  Zap,
} from 'lucide-react';
import { BatteryRing } from './BatteryRing';
import { UsbSafetyCard } from './UsbSafetyCard';
import { getOverheatLevel, SOS_BATTERY_PCT } from '../lib/alerts';
import { useI18n } from '../lib/I18nContext';
import {
  calculateEstimatedMinutes,
  calculateShareableMah,
  estimateBatteryCapacityMah,
  formatDurationMinutes,
  getTrustLabel,
} from '../lib/deviceBattery';
import { GEAR_OPTIONS, sanitizeGearList } from '../lib/gear';
import type { HardwareBatteryInfo, UsbSafetyStatus } from '../lib/nativeBattery';
import { clampNumber, VALIDATION_LIMITS } from '../lib/validation';
import type {
  GearOption,
  MemberProfile,
  PowerRequest,
  PowerSession,
  PowerSpeed,
} from '../types/models';

interface HomeViewProps {
  profile: MemberProfile;
  batterySupported: boolean;
  isChargingDevice: boolean;
  dischargingMinutes: number | null;
  hardwareInfo: HardwareBatteryInfo | null;
  usbSafety: UsbSafetyStatus | null;
  onRefreshUsbSafety: () => Promise<void>;
  activeSession: PowerSession | null;
  pendingIncomingCount: number;
  nearbyAvailableCount: number;
  onUpdatePrefs: (patch: Partial<MemberProfile>) => Promise<void>;
  onOpenNearby: () => void;
  onTriggerSos?: () => void;
  onOpenRequests: () => void;
  onOpenActiveSession: () => void;
}

export function HomeView({
  profile,
  batterySupported,
  isChargingDevice,
  dischargingMinutes,
  hardwareInfo,
  usbSafety,
  onRefreshUsbSafety,
  activeSession,
  pendingIncomingCount,
  nearbyAvailableCount,
  onUpdatePrefs,
  onOpenNearby,
  onTriggerSos,
  onOpenRequests,
  onOpenActiveSession,
}: HomeViewProps) {
  const { t } = useI18n();
  const effectiveCapacityMah =
    profile.batteryCapacityMah && profile.batteryCapacityMah >= VALIDATION_LIMITS.batteryCapacityMin
      ? profile.batteryCapacityMah
      : hardwareInfo?.designCapacityMah && hardwareInfo.designCapacityMah >= VALIDATION_LIMITS.batteryCapacityMin
        ? hardwareInfo.designCapacityMah
        : estimateBatteryCapacityMah(profile.deviceModel);

  const offeredGear = sanitizeGearList(profile.offeredGear);
  const [draftCurrent, setDraftCurrent] = useState(profile.currentBatteryPct);
  const [draftShareUntil, setDraftShareUntil] = useState(profile.shareUntilPct);
  const [draftMinPreserve, setDraftMinPreserve] = useState(profile.minPreservePct);
  const [editingCapacity, setEditingCapacity] = useState(false);
  const [capacityInput, setCapacityInput] = useState(String(effectiveCapacityMah));
  const saveTimerRef = useRef<number | null>(null);

  const toggleGear = (gearId: GearOption) => {
    const next = offeredGear.includes(gearId)
      ? offeredGear.filter((g) => g !== gearId)
      : [...offeredGear, gearId];
    void onUpdatePrefs({ offeredGear: next });
  };

  useEffect(() => {
    setDraftCurrent(profile.currentBatteryPct);
    setDraftShareUntil(profile.shareUntilPct);
    setDraftMinPreserve(profile.minPreservePct);
  }, [profile.currentBatteryPct, profile.shareUntilPct, profile.minPreservePct]);

  useEffect(() => {
    setCapacityInput(String(effectiveCapacityMah));
  }, [effectiveCapacityMah]);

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

  const handleSaveCapacity = () => {
    const parsed = Number(capacityInput);
    const clamped = clampNumber(
      Number.isFinite(parsed) && parsed > 0 ? parsed : effectiveCapacityMah,
      VALIDATION_LIMITS.batteryCapacityMin,
      VALIDATION_LIMITS.batteryCapacityMax,
    );
    setCapacityInput(String(clamped));
    setEditingCapacity(false);
    void onUpdatePrefs({ batteryCapacityMah: clamped });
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
    effectiveCapacityMah,
  );
  const osRemainingLabel = formatDurationMinutes(dischargingMinutes);

  const trustLabel = getTrustLabel(profile.trustScore, profile.reviewCount);
  const overheatLevel = getOverheatLevel(hardwareInfo?.temperatureC);
  const showSosBanner = draftCurrent <= SOS_BATTERY_PCT && !isChargingDevice;

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting & single primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
            {t.greeting}, {profile.displayName.split(' ')[0]}
          </h1>
          <p className="text-sm text-[#56685C] dark:text-[#93A498]">
            {nearbyAvailableCount} {t.helpersAvailable} · {trustLabel}
            {profile.reviewCount > 0 ? ` (${profile.trustScore.toFixed(1)}/5)` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNearby}
          className="min-h-[46px] px-5 rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#1EA850] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          {t.findBatteryNearby}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Overheat safety alert */}
      {overheatLevel !== 'none' && hardwareInfo?.temperatureC !== undefined && (
        <div
          role="alert"
          className={`rounded-2xl p-4 flex items-start gap-3 border ${
            overheatLevel === 'critical'
              ? 'bg-red-500/15 border-red-500/40 text-red-900 dark:text-red-200'
              : 'bg-amber-500/15 border-amber-500/35 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              overheatLevel === 'critical'
                ? 'bg-red-500/20 text-red-600 dark:text-red-300'
                : 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
            }`}
          >
            <Flame className="w-5 h-5" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-bold">
              {overheatLevel === 'critical' ? t.batteryOverheating : t.batteryWarm} ({hardwareInfo.temperatureC.toFixed(1)}°C)
            </p>
            <p className="text-xs leading-relaxed opacity-90">
              Pause battery sharing, unplug any cable or remove thick cases, and let your phone cool down in the shade before continuing.
            </p>
          </div>
        </div>
      )}

      {/* SOS low-battery quick rescue button under 20% */}
      {showSosBanner && (
        <div className="rounded-2xl bg-red-600/10 dark:bg-red-500/15 border border-red-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-red-800 dark:text-red-200">
                {t.lowBatterySos} ({draftCurrent}%)
              </p>
              <p className="text-xs text-red-700/90 dark:text-red-200/80">
                Jump straight to the closest available helper and request a meetup.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onTriggerSos || onOpenNearby}
            className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            {t.sosButton}
          </button>
        </div>
      )}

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
                {t.activeSession}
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
                {t.yourBattery}
              </h2>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] mt-0.5">
                {batterySupported
                  ? `Live${isChargingDevice ? ' · Charging' : ''} · ${profile.deviceModel || 'Android device'}`
                  : `Manual estimate · ${profile.deviceModel || 'Device'}`}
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
              {profile.availableForSharing ? t.sharingOn : t.sharingOff}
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
                <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">{t.availableToShare}</span>
                <span className="font-mono font-semibold tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
                  {shareablePct}%
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-[#E7EDE8] dark:border-[#1A221D] pb-2">
                <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">Battery size</span>
                {editingCapacity ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={VALIDATION_LIMITS.batteryCapacityMin}
                      max={VALIDATION_LIMITS.batteryCapacityMax}
                      value={capacityInput}
                      onChange={(e) => setCapacityInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveCapacity();
                        if (e.key === 'Escape') {
                          setCapacityInput(String(effectiveCapacityMah));
                          setEditingCapacity(false);
                        }
                      }}
                      aria-label="Battery capacity in mAh"
                      className="w-20 h-7 rounded-md bg-[#F2F6F3] dark:bg-[#17201B] border border-[#22C55E] px-2 text-right text-xs font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCapacity}
                      className="h-7 px-2 rounded-md bg-[#22C55E] text-[#051B0C] text-[11px] font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingCapacity(true)}
                    className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED] hover:text-[#16A34A] dark:hover:text-[#4ADE80] cursor-pointer"
                  >
                    <span>{effectiveCapacityMah} mAh</span>
                    <span className="font-sans text-[11px] font-medium text-[#16A34A] dark:text-[#4ADE80]">
                      Edit
                    </span>
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between border-b border-[#E7EDE8] dark:border-[#1A221D] pb-2">
                <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">Shareable charge</span>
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
              {osRemainingLabel && (
                <div className="flex items-center justify-between pt-2 border-t border-[#E7EDE8] dark:border-[#1A221D]">
                  <span className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">OS est. remaining</span>
                  <span className="font-mono text-xs font-medium tabular-nums text-[#4C5E52] dark:text-[#A9B9AE]">
                    {osRemainingLabel}
                  </span>
                </div>
              )}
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

          {/* Native Android hardware battery telemetry (when plugin is active) */}
          {hardwareInfo && (
            <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#131A16] border border-[#DCE3DD] dark:border-[#1E2721] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[#22C55E]" />
                  Hardware battery info
                </span>
                <span className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93] truncate">
                  {hardwareInfo.pluggedType}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                {hardwareInfo.temperatureC !== undefined && (
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#5A6B60] dark:text-[#8E9F93]">Temp</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                      {hardwareInfo.temperatureC.toFixed(1)}°C
                    </span>
                  </div>
                )}
                {hardwareInfo.voltageMv !== undefined && (
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#5A6B60] dark:text-[#8E9F93]">Voltage</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                      {hardwareInfo.voltageMv} mV
                    </span>
                  </div>
                )}
                {hardwareInfo.health && (
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#5A6B60] dark:text-[#8E9F93]">Health</span>
                    <span className="font-semibold text-[#16A34A] dark:text-[#4ADE80]">
                      {hardwareInfo.health}
                    </span>
                  </div>
                )}
                {hardwareInfo.technology && (
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#5A6B60] dark:text-[#8E9F93]">Type</span>
                    <span className="font-mono text-[#0E1511] dark:text-[#ECF1ED]">
                      {hardwareInfo.technology}
                    </span>
                  </div>
                )}
                {hardwareInfo.cycleCount !== undefined && (
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#5A6B60] dark:text-[#8E9F93]">Cycles</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                      {hardwareInfo.cycleCount}
                    </span>
                  </div>
                )}
                {hardwareInfo.chargeCounterMah !== undefined && (
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#5A6B60] dark:text-[#8E9F93]">Charge left</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                      {Math.round(hardwareInfo.chargeCounterMah)} mAh
                    </span>
                  </div>
                )}
              </div>
              {hardwareInfo.designCapacityMah &&
                hardwareInfo.designCapacityMah !== profile.batteryCapacityMah && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdatePrefs({
                        batteryCapacityMah: clampNumber(
                          hardwareInfo.designCapacityMah!,
                          VALIDATION_LIMITS.batteryCapacityMin,
                          VALIDATION_LIMITS.batteryCapacityMax,
                        ),
                      })
                    }
                    className="w-full min-h-[34px] rounded-lg bg-[#22C55E]/15 text-[#15803D] dark:text-[#4ADE80] text-[11px] font-semibold hover:bg-[#22C55E]/25 transition-colors cursor-pointer"
                  >
                    Use detected {hardwareInfo.designCapacityMah} mAh capacity
                  </button>
                )}
            </div>
          )}

          {/* Spare gear / chargers offered instead of phone-to-phone sharing */}
          <div className="space-y-2.5 pt-3 border-t border-[#E7EDE8] dark:border-[#1A221D]">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
                <Plug className="w-3.5 h-3.5 text-[#22C55E]" />
                Spare gear I can lend
              </p>
              <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
                Have a power bank or charger instead of sharing phone battery? Select what you carry.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {GEAR_OPTIONS.map((gear) => {
                const selected = offeredGear.includes(gear.id);
                return (
                  <button
                    key={gear.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGear(gear.id)}
                    className={`min-h-[38px] px-2.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer text-left truncate ${
                      selected
                        ? 'bg-[#22C55E] border-[#22C55E] text-[#051B0C] font-semibold'
                        : 'bg-[#F4F7F5] dark:bg-[#141C17] border-[#DCE3DD] dark:border-[#222C25] text-[#4C5E52] dark:text-[#9AA99E] hover:border-[#22C55E]/50'
                    }`}
                  >
                    {gear.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sharing Customization Card */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
              {t.powerThresholds}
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
                  {t.shareDownTo}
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
                  {t.minPreserve}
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
                {t.preferredSpeed}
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

      {/* Real-time USB data-theft / juice-jacking safety shield */}
      <UsbSafetyCard
        usbSafety={usbSafety}
        onRefresh={onRefreshUsbSafety}
        compact={!usbSafety || usbSafety.riskLevel === 'safe'}
      />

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
