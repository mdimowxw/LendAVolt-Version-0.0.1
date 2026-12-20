import type { GearOption } from '../types/models';

export interface GearMeta {
  id: GearOption;
  label: string;
  shortLabel: string;
}

export const GEAR_OPTIONS: GearMeta[] = [
  { id: 'power_bank', label: 'Power bank', shortLabel: 'Power bank' },
  { id: 'usb_c', label: 'USB-C charger / cable', shortLabel: 'USB-C' },
  { id: 'micro_usb', label: 'Micro-USB cable', shortLabel: 'Micro-USB' },
  { id: 'lightning', label: 'Lightning (iPhone)', shortLabel: 'Lightning' },
  { id: 'wall_adapter', label: 'Wall adapter', shortLabel: 'Wall plug' },
  { id: 'qi_pad', label: 'Wireless pad', shortLabel: 'Qi pad' },
];

export const ALLOWED_GEAR_IDS: readonly GearOption[] = GEAR_OPTIONS.map((g) => g.id);

export function getGearShortLabel(id: GearOption): string {
  return GEAR_OPTIONS.find((g) => g.id === id)?.shortLabel || id;
}

export function getGearLabel(id: GearOption): string {
  return GEAR_OPTIONS.find((g) => g.id === id)?.label || id;
}

export function sanitizeGearList(raw: unknown): GearOption[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<GearOption>();
  for (const item of raw) {
    if (typeof item === 'string' && ALLOWED_GEAR_IDS.includes(item as GearOption)) {
      valid.add(item as GearOption);
    }
  }
  return Array.from(valid).slice(0, 6);
}
