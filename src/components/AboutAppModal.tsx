import { BatteryCharging, ShieldCheck, Users, X } from 'lucide-react';

interface AboutAppModalProps {
  onClose: () => void;
}

export function AboutAppModal({ onClose }: AboutAppModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Why LendAVolt was made"
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0E1310] border border-[#DCE3DD] dark:border-[#1E2721] p-6 pb-safe space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              <BatteryCharging className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                Why LendAVolt was made
              </h2>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
                Our mission &amp; story
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#5A6B60] dark:text-[#8E9F93] hover:bg-[#EDF2EE] dark:hover:bg-[#19211C] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-[#3C4D42] dark:text-[#B4C4B9] leading-relaxed">
          <p>
            Hitting 1% battery away from home or school is stressful—especially when you just need one more call, map, or message to get back safely.
          </p>
          <p>
            <strong className="text-[#0E1511] dark:text-[#ECF1ED]">LendAVolt</strong> was built to turn everyday moments into simple community help: connecting people nearby who have spare phone charge, a power bank, or an extra cable to lend in safe public places.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#202B24] p-3.5 space-y-1">
            <Users className="w-4 h-4 text-[#22C55E]" />
            <p className="font-semibold text-[#0E1511] dark:text-[#ECF1ED]">Community first</p>
            <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
              Real ratings and verified profiles build local trust.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#202B24] p-3.5 space-y-1">
            <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
            <p className="font-semibold text-[#0E1511] dark:text-[#ECF1ED]">Safe by design</p>
            <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
              Approximate areas only and USB data safety warnings.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#22C55E] text-[#051B0C] text-sm font-semibold hover:bg-[#1EA850] transition-colors cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
