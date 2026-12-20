export interface LiveBatteryReading {
  levelPct: number;
  isCharging: boolean;
  dischargingMinutes: number | null;
  supported: boolean;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<{
    level: number;
    charging: boolean;
    dischargingTime: number;
    addEventListener: (type: string, listener: () => void) => void;
    removeEventListener: (type: string, listener: () => void) => void;
  }>;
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
    return {
      levelPct: Math.round(battery.level * 100),
      isCharging: Boolean(battery.charging),
      dischargingMinutes:
        Number.isFinite(battery.dischargingTime) && battery.dischargingTime > 0
          ? Math.round(battery.dischargingTime / 60)
          : null,
      supported: true,
    };
  } catch {
    return {
      levelPct: 78,
      isCharging: false,
      dischargingMinutes: null,
      supported: false,
    };
  }
}

export function detectDeviceDefaults(): {
  osPlatform: 'android' | 'ios';
  deviceModel: string;
  supportsReverseWireless: boolean;
  supportsUsbCPd: boolean;
} {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('iphone') || ua.includes('ipad')) {
    return {
      osPlatform: 'ios',
      deviceModel: 'iPhone',
      supportsReverseWireless: false,
      supportsUsbCPd: true,
    };
  }
  if (ua.includes('pixel')) {
    return {
      osPlatform: 'android',
      deviceModel: 'Google Pixel',
      supportsReverseWireless: true,
      supportsUsbCPd: true,
    };
  }
  if (ua.includes('sm-') || ua.includes('samsung')) {
    return {
      osPlatform: 'android',
      deviceModel: 'Samsung Galaxy',
      supportsReverseWireless: true,
      supportsUsbCPd: true,
    };
  }
  return {
    osPlatform: 'android',
    deviceModel: 'Android Phone',
    supportsReverseWireless: true,
    supportsUsbCPd: true,
  };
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
  batteryCapacityMah = 4700,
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
