import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BatteryCharging, MapPin, ShieldCheck, X } from 'lucide-react';

interface WelcomeTourModalProps {
  onClose: () => void;
}

const TOUR_STEPS = [
  {
    icon: BatteryCharging,
    title: 'Set your battery limits',
    description:
      'Choose how low you are comfortable sharing your battery and your minimum preserve limit. LendAVolt warns you if you hit your limit or if your phone gets too warm.',
    tip: 'You can also list spare cables or a power bank on Home so neighbors know what you carry.',
  },
  {
    icon: MapPin,
    title: 'Meet safely in public',
    description:
      'Your exact home address is never shown. Pick a preset public spot like a cafe or library, open approximate walking directions, and confirm your 4-digit meetup match code.',
    tip: 'Use the quick-tap chat replies inside any session to say when you arrive.',
  },
  {
    icon: ShieldCheck,
    title: 'Stay safe while charging',
    description:
      'When plugging into someone else’s phone or charger, always choose "Charging only / No data transfer" and keep your screen locked. Report or block anyone who makes you uncomfortable.',
    tip: 'You can replay this quick guide anytime inside Account.',
  },
];

export function WelcomeTourModal({ onClose }: WelcomeTourModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = TOUR_STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to LendAVolt"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white dark:bg-[#0E1310] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Step ${stepIndex + 1} of ${TOUR_STEPS.length}`}>
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.title}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-7 bg-[#22C55E]'
                    : 'w-2 bg-[#DCE3DD] dark:bg-[#233028]'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skip welcome tour"
            className="text-xs font-medium text-[#5A6B60] dark:text-[#8E9F93] hover:text-[#0E1511] dark:hover:text-[#ECF1ED] inline-flex items-center gap-1 cursor-pointer min-h-[36px] px-2"
          >
            Skip
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#16A34A] dark:text-[#4ADE80]">
              Step {stepIndex + 1} of {TOUR_STEPS.length}
            </p>
            <h2 className="text-xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
              {current.title}
            </h2>
            <p className="text-sm text-[#4C5E52] dark:text-[#A4B3A9] leading-relaxed">
              {current.description}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3.5 text-xs text-[#54665A] dark:text-[#96A89C] leading-relaxed">
            {current.tip}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {stepIndex > 0 && (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="min-h-[46px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onClose();
              } else {
                setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
              }
            }}
            className="flex-1 min-h-[46px] px-5 rounded-xl bg-[#22C55E] hover:bg-[#1EA850] text-[#051B0C] text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            {isLast ? 'Start using LendAVolt' : 'Next'}
            {!isLast && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
