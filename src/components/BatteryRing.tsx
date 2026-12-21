import { Zap } from 'lucide-react';

interface BatteryRingProps {
  percentage: number;
  preserveThreshold: number;
  isCharging?: boolean;
  available?: boolean;
}

export function BatteryRing({
  percentage,
  preserveThreshold,
  isCharging = false,
  available = false,
}: BatteryRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped / 100);
  const preserveAngle = (preserveThreshold / 100) * 360 - 90;
  const rad = (preserveAngle * Math.PI) / 180;
  const markerX = 80 + radius * Math.cos(rad);
  const markerY = 80 + radius * Math.sin(rad);

  const ringColor =
    clamped <= 15 ? '#EF4444' : clamped <= 30 ? '#F59E0B' : 'var(--accent-primary, #22C55E)';

  return (
    <div className="relative w-40 h-40 shrink-0 select-none">
      <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="12"
          className="text-[#E3EAE4] dark:text-[#1A221D]"
        />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>

      {/* Preserve minimum threshold notch */}
      <svg viewBox="0 0 160 160" className="w-full h-full absolute inset-0 pointer-events-none" aria-hidden="true">
        <circle
          cx={markerX}
          cy={markerY}
          r="4.5"
          className="fill-[#070A08] dark:fill-[#ECF1ED] stroke-white dark:stroke-[#070A08]"
          strokeWidth="2"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="flex items-baseline gap-0.5 tabular-nums">
          <span className="text-4xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
            {clamped}
          </span>
          <span className="text-base font-medium text-[#5A6B60] dark:text-[#8E9F93]">%</span>
        </div>
        <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#4F6155] dark:text-[#96A89B]">
          {isCharging && <Zap className="w-3.5 h-3.5 text-[#22C55E]" />}
          {isCharging ? 'Charging' : available ? 'Ready to share' : 'Standby'}
        </span>
      </div>
    </div>
  );
}
