export interface LiveBatteryReading {
  levelPct: number;
  isCharging: boolean;
  dischargingMinutes: number | null;
  supported: boolean;
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  dischargingTime: number;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
}

export interface DeviceCapacityPreset {
  label: string;
  capacityMah: number;
  matchers: string[];
  supportsReverseWireless: boolean;
}

export const DEFAULT_BATTERY_CAPACITY_MAH = 4700;

export const DEVICE_CAPACITY_PRESETS: DeviceCapacityPreset[] = [
  { label: 'Samsung Galaxy A05s', capacityMah: 5000, matchers: ['sm-a057', 'a05s'], supportsReverseWireless: false },
  { label: 'Samsung Galaxy A55 / A54', capacityMah: 5000, matchers: ['sm-a55', 'sm-a54', 'a55', 'a54'], supportsReverseWireless: false },
  { label: 'Samsung Galaxy S25 Ultra', capacityMah: 5000, matchers: ['sm-s938', 's25 ultra'], supportsReverseWireless: true },
  { label: 'Samsung Galaxy S24 Ultra', capacityMah: 5000, matchers: ['sm-s928', 's24 ultra'], supportsReverseWireless: true },
  { label: 'Samsung Galaxy S23 Ultra', capacityMah: 5000, matchers: ['sm-s918', 's23 ultra'], supportsReverseWireless: true },
  { label: 'Samsung Galaxy S25+ / S24+', capacityMah: 4900, matchers: ['sm-s936', 'sm-s926', 's25+', 's24+'], supportsReverseWireless: true },
  { label: 'Samsung Galaxy S25 / S24', capacityMah: 4000, matchers: ['sm-s931', 'sm-s921', 's25', 's24'], supportsReverseWireless: true },
  { label: 'Google Pixel 9 Pro XL', capacityMah: 5060, matchers: ['pixel 9 pro xl'], supportsReverseWireless: true },
  { label: 'Google Pixel 9 / 9 Pro', capacityMah: 4700, matchers: ['pixel 9'], supportsReverseWireless: true },
  { label: 'Google Pixel 8 Pro', capacityMah: 5050, matchers: ['pixel 8 pro'], supportsReverseWireless: true },
  { label: 'Google Pixel 8a', capacityMah: 4492, matchers: ['pixel 8a'], supportsReverseWireless: false },
  { label: 'Google Pixel 8', capacityMah: 4575, matchers: ['pixel 8'], supportsReverseWireless: true },
  { label: 'OnePlus 13', capacityMah: 6000, matchers: ['oneplus 13', 'cph2653', 'cph2649'], supportsReverseWireless: true },
  { label: 'OnePlus 12', capacityMah: 5400, matchers: ['oneplus 12', 'cph2581', 'cph2573'], supportsReverseWireless: true },
  { label: 'iPhone 16 Pro Max', capacityMah: 4685, matchers: ['iphone 16 pro max'], supportsReverseWireless: false },
  { label: 'iPhone 16 Plus', capacityMah: 4674, matchers: ['iphone 16 plus'], supportsReverseWireless: false },
  { label: 'iPhone 16 Pro', capacityMah: 3582, matchers: ['iphone 16 pro'], supportsReverseWireless: false },
  { label: 'iPhone 16', capacityMah: 3561, matchers: ['iphone 16'], supportsReverseWireless: false },
  { label: 'iPhone 15 Pro Max', capacityMah: 4422, matchers: ['iphone 15 pro max'], supportsReverseWireless: false },
  { label: 'iPhone 15 Pro', capacityMah: 3274, matchers: ['iphone 15 pro'], supportsReverseWireless: false },
  { label: 'iPhone 15', capacityMah: 3349, matchers: ['iphone 15'], supportsReverseWireless: false },
];

function toReading(battery: BatteryManagerLike): LiveBatteryReading {
  return {
    levelPct: Math.max(0, Math.min(100, Math.round(battery.level * 100))),
    isCharging: Boolean(battery.charging),
    dischargingMinutes:
      !battery.charging && Number.isFinite(battery.dischargingTime) && battery.dischargingTime > 0
        ? Math.round(battery.dischargingTime / 60)
        : null,
    supported: true,
  };
}

export async function readDeviceBattery(): Promise<LiveBatteryReading> {
  const nav = navigator as NavigatorWithBattery;
  if (typeof nav.getBattery !== 'function') {
    return {
      levelPct: 78,
      isCharging: false,
      dischargingMinutes: null,
      supported: false,
    };
  }
  try {
    const battery = await nav.getBattery();
    return toReading(battery);
  } catch {
    return {
      levelPct: 78,
      isCharging: false,
      dischargingMinutes: null,
      supported: false,
    };
  }
}

export function subscribeDeviceBattery(
  onUpdate: (reading: LiveBatteryReading) => void,
): () => void {
  const nav = navigator as NavigatorWithBattery;
  if (typeof nav.getBattery !== 'function') {
    return () => {};
  }
  let cancelled = false;
  let batteryRef: BatteryManagerLike | null = null;

  const handleChange = () => {
    if (!cancelled && batteryRef) {
      onUpdate(toReading(batteryRef));
    }
  };

  void nav
    .getBattery()
    .then((battery) => {
      if (cancelled) return;
      batteryRef = battery;
      onUpdate(toReading(battery));
      battery.addEventListener('levelchange', handleChange);
      battery.addEventListener('chargingchange', handleChange);
      battery.addEventListener('dischargingtimechange', handleChange);
      battery.addEventListener('chargingtimechange', handleChange);
    })
    .catch(() => {
      // Ignore WebView battery API errors
    });

  return () => {
    cancelled = true;
    if (batteryRef) {
      batteryRef.removeEventListener('levelchange', handleChange);
      batteryRef.removeEventListener('chargingchange', handleChange);
      batteryRef.removeEventListener('dischargingtimechange', handleChange);
      batteryRef.removeEventListener('chargingtimechange', handleChange);
    }
  };
}

export function estimateBatteryCapacityMah(deviceModel?: string): number {
  if (!deviceModel) return DEFAULT_BATTERY_CAPACITY_MAH;
  const lower = deviceModel.toLowerCase();
  const match = DEVICE_CAPACITY_PRESETS.find((preset) =>
    preset.matchers.some((m) => lower.includes(m)),
  );
  if (match) return match.capacityMah;
  if (lower.includes('galaxy a')) return 5000;
  if (lower.includes('samsung') || lower.includes('sm-')) return 5000;
  if (lower.includes('xiaomi') || lower.includes('redmi') || lower.includes('poco')) return 5000;
  if (lower.includes('oneplus')) return 5400;
  if (lower.includes('iphone')) return 3561;
  return DEFAULT_BATTERY_CAPACITY_MAH;
}

export function detectDeviceDefaults(): {
  osPlatform: 'android' | 'ios';
  deviceModel: string;
  batteryCapacityMah: number;
  supportsReverseWireless: boolean;
  supportsUsbCPd: boolean;
} {
  const ua = navigator.userAgent;
  const lower = ua.toLowerCase();

  const presetMatch = DEVICE_CAPACITY_PRESETS.find((preset) =>
    preset.matchers.some((m) => lower.includes(m)),
  );
  if (presetMatch) {
    return {
      osPlatform: lower.includes('iphone') || lower.includes('ipad') ? 'ios' : 'android',
      deviceModel: presetMatch.label,
      batteryCapacityMah: presetMatch.capacityMah,
      supportsReverseWireless: presetMatch.supportsReverseWireless,
      supportsUsbCPd: true,
    };
  }

  if (lower.includes('iphone') || lower.includes('ipad')) {
    return {
      osPlatform: 'ios',
      deviceModel: 'iPhone',
      batteryCapacityMah: 3561,
      supportsReverseWireless: false,
      supportsUsbCPd: true,
    };
  }
  if (lower.includes('pixel')) {
    return {
      osPlatform: 'android',
      deviceModel: 'Google Pixel',
      batteryCapacityMah: 4700,
      supportsReverseWireless: true,
      supportsUsbCPd: true,
    };
  }
  const samsungCode = ua.match(/\b(SM-[A-Z0-9]+)\b/i);
  if (samsungCode || lower.includes('samsung')) {
    const code = samsungCode ? ` (${samsungCode[1].toUpperCase()})` : '';
    const isASeries = Boolean(samsungCode && /^sm-a/i.test(samsungCode[1]));
    return {
      osPlatform: 'android',
      deviceModel: `Samsung Galaxy${code}`,
      batteryCapacityMah: 5000,
      supportsReverseWireless: !isASeries,
      supportsUsbCPd: true,
    };
  }
  return {
    osPlatform: 'android',
    deviceModel: 'Android Phone',
    batteryCapacityMah: DEFAULT_BATTERY_CAPACITY_MAH,
    supportsReverseWireless: true,
    supportsUsbCPd: true,
  };
}

export function formatDurationMinutes(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return '';
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function calculateEstimatedMinutes(
  currentPct: number,
  shareUntilPct: number,
  speed: 'standard' | 'fast' | 'eco',
): number {
  const delta = Math.max(0, currentPct - shareUntilPct);
  if (delta === 0) return 0;
  const ratePerMinute = speed === 'fast' ? 1.4 : speed === 'standard' ? 0.9 : 0.6;
  return Math.max(4, Math.round(delta / ratePerMinute));
}

export function calculateShareableMah(
  currentPct: number,
  shareUntilPct: number,
  batteryCapacityMah = DEFAULT_BATTERY_CAPACITY_MAH,
): number {
  const delta = Math.max(0, currentPct - shareUntilPct);
  return Math.round((delta / 100) * batteryCapacityMah);
}

export function getTrustLabel(score: number, reviewCount: number): string {
  if (reviewCount === 0 || score === 0) return 'New user';
  if (score >= 4.8) return 'Excellent';
  if (score >= 4.3) return 'Very trusted';
  if (score >= 3.5) return 'Good reputation';
  return 'Building trust';
}

export function computeDistanceMiles(
  lat1?: number,
  lng1?: number,
  lat2?: number,
  lng2?: number,
): number {
  if (
    lat1 === undefined ||
    lng1 === undefined ||
    lat2 === undefined ||
    lng2 === undefined
  ) {
    return 0.5;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(r * c * 100) / 100;
}

export function jitterCoordinate(value: number, seedOffset: number): number {
  // Rounds/offsets coordinates slightly (~150-250m) so exact addresses are never exposed.
  return Math.round((value + seedOffset) * 1000) / 1000;
}
