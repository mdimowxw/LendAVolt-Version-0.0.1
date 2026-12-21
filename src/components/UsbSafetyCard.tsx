import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Usb,
} from 'lucide-react';
import type { UsbSafetyStatus } from '../lib/nativeBattery';

interface UsbSafetyCardProps {
  usbSafety: UsbSafetyStatus | null;
  onRefresh?: () => Promise<void>;
  compact?: boolean;
}

const SAFETY_TIPS = [
  'On the Android USB notification, always choose "Charging only / No data transfer".',
  'Never tap "Allow" on file-access or "Allow USB debugging?" popups while borrowing power.',
  'Keep your phone screen locked while plugged into someone else’s charger or phone.',
  'When possible, use your own cable, wireless Battery Share, or a charge-only USB data blocker.',
];

export function UsbSafetyCard({
  usbSafety,
  onRefresh,
  compact = false,
}: UsbSafetyCardProps) {
  const [expanded, setExpanded] = useState(!compact);
  const [refreshing, setRefreshing] = useState(false);
  const [checks, setChecks] = useState({
    chargeOnly: false,
    adbOff: false,
    screenLocked: false,
  });

  const handleRecheck = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const risk = usbSafety?.riskLevel ?? 'safe';
  const isWarning = usbSafety !== null && risk === 'warning';
  const isCaution = usbSafety !== null && risk === 'caution';
  const allChecked = checks.chargeOnly && checks.adbOff && checks.screenLocked;

  const containerTone = isWarning
    ? 'bg-red-500/10 border-red-500/35'
    : isCaution
      ? 'bg-amber-500/10 border-amber-500/30'
      : 'bg-white dark:bg-[#0F1411] border-[#DCE3DD] dark:border-[#1E2721]';

  const statusTitle = !usbSafety
    ? 'USB Safety Shield · Pre-charge check'
    : isWarning
      ? 'USB data exposure detected'
      : isCaution
        ? 'USB power link active — verify Charge Only'
        : 'No active USB data link detected';

  const statusSubtitle = !usbSafety
    ? 'Live USB port monitoring runs inside the Android APK with the updated native plugin.'
    : isWarning
      ? 'A data-transfer mode, USB debugging, or HID/storage accessory is active while connected.'
      : isCaution
        ? usbSafety.adbEnabled
          ? 'USB Debugging is turned ON in Developer Options. Turn it off before borrowing power.'
          : 'You are connected over USB. Keep your screen locked and confirm no data transfer is allowed.'
        : usbSafety.pluggedType === 'Wireless'
          ? 'Charging wirelessly — no physical USB data lines connected.'
          : usbSafety.pluggedType === 'AC'
            ? 'Connected to an AC wall adapter with no active USB data mode.'
            : 'Unplugged with USB Debugging off.';

  return (
    <section className={`rounded-3xl border p-5 space-y-4 ${containerTone}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isWarning
                ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                : isCaution
                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                  : 'bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80]'
            }`}
          >
            {isWarning ? (
              <ShieldAlert className="w-5 h-5" />
            ) : isCaution ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <h2 className="text-sm font-bold text-[#0E1511] dark:text-[#ECF1ED]">
              {statusTitle}
            </h2>
            <p className="text-xs text-[#526357] dark:text-[#96A79B] leading-relaxed">
              {statusSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {usbSafety && onRefresh && (
            <button
              type="button"
              onClick={() => void handleRecheck()}
              aria-label="Re-check USB safety status"
              className="min-w-[36px] min-h-[36px] rounded-xl border border-[#D4DDD6] dark:border-[#242F27] flex items-center justify-center text-[#54665A] dark:text-[#93A498] hover:text-[#0E1511] dark:hover:text-[#ECF1ED] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Hide USB safety details' : 'Show USB safety details'}
            className="min-w-[36px] min-h-[36px] rounded-xl border border-[#D4DDD6] dark:border-[#242F27] flex items-center justify-center text-[#54665A] dark:text-[#93A498] hover:text-[#0E1511] dark:hover:text-[#ECF1ED] cursor-pointer"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Live native Android USB telemetry */}
      {usbSafety && (
        <div className="grid sm:grid-cols-3 gap-2.5 text-xs pt-2 border-t border-[#E4EBE5] dark:border-[#1D2620]">
          <div className="flex items-center justify-between sm:block">
            <span className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">Port / source</span>
            <p className="font-mono font-semibold text-[#0E1511] dark:text-[#ECF1ED] mt-0.5">
              {usbSafety.pluggedType}
              {usbSafety.usbConfigured ? ' · handshake' : ''}
            </p>
          </div>
          <div className="flex items-center justify-between sm:block">
            <span className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">USB Debugging</span>
            <p
              className={`font-semibold mt-0.5 ${
                usbSafety.adbEnabled
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-[#16A34A] dark:text-[#4ADE80]'
              }`}
            >
              {usbSafety.adbEnabled ? 'ON (Turn off)' : 'OFF'}
            </p>
          </div>
          <div className="flex items-center justify-between sm:block">
            <span className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">Active data modes</span>
            <p className="font-mono font-semibold text-[#0E1511] dark:text-[#ECF1ED] mt-0.5 truncate">
              {usbSafety.dataTransferModes.length > 0
                ? usbSafety.dataTransferModes.join(', ')
                : 'None'}
            </p>
          </div>
        </div>
      )}

      {usbSafety && usbSafety.attachedDevices.length > 0 && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/25 p-3 text-xs text-red-700 dark:text-red-300 space-y-1">
          <p className="font-semibold inline-flex items-center gap-1.5">
            <Usb className="w-3.5 h-3.5" />
            Attached USB peripheral detected
          </p>
          <p>{usbSafety.attachedDevices.join(' · ')}</p>
        </div>
      )}

      {expanded && (
        <div className="space-y-3.5 pt-2 border-t border-[#E4EBE5] dark:border-[#1D2620]">
          {/* Pre-charge checklist when native plugin is not yet active */}
          {!usbSafety && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                  Quick safety check before plugging in
                </p>
                {allChecked && (
                  <span className="text-[11px] font-medium text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Ready
                  </span>
                )}
              </div>
              {[
                { key: 'chargeOnly' as const, label: 'USB mode set to "Charging only / No data transfer"' },
                { key: 'adbOff' as const, label: 'Developer Options → USB Debugging is turned off' },
                { key: 'screenLocked' as const, label: 'I will keep my screen locked while charging' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 text-xs text-[#3C4D42] dark:text-[#B4C4B9] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checks[item.key]}
                    onChange={(e) =>
                      setChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#22C55E] shrink-0"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          )}

          {/* Anti-juice-jacking guidance */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#22C55E]" />
              How to protect your data while charging
            </p>
            <ul className="space-y-1 text-[11px] text-[#56685C] dark:text-[#93A498] leading-relaxed list-disc pl-4">
              {SAFETY_TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>

          <p className="text-[11px] text-[#64756A] dark:text-[#7E9084] leading-relaxed">
            Honest limit: LendAVolt monitors Android&apos;s own USB data flags, USB Debugging state, and attached peripherals—no app can scan inside another charger or phone for hidden firmware malware. For full physical protection, use wireless charging or a hardware USB data blocker.
          </p>
        </div>
      )}
    </section>
  );
}
