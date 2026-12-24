export type DistanceUnit = 'km' | 'mi';

const DISTANCE_UNIT_KEY = 'lendavolt_distance_unit';
const WELCOME_TOUR_KEY = 'lendavolt_welcome_tour_seen_v1';
const FAVORITE_HELPERS_KEY = 'lendavolt_favorite_helpers';

export function loadFavoriteHelperIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITE_HELPERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 100)
      : [];
  } catch {
    return [];
  }
}

export function saveFavoriteHelperIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVORITE_HELPERS_KEY, JSON.stringify(ids.slice(0, 100)));
  } catch {
    // Ignore storage errors
  }
}

export function loadDistanceUnit(): DistanceUnit {
  if (typeof window === 'undefined') return 'km';
  try {
    const raw = window.localStorage.getItem(DISTANCE_UNIT_KEY);
    return raw === 'mi' ? 'mi' : 'km';
  } catch {
    return 'km';
  }
}

export function saveDistanceUnit(unit: DistanceUnit): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DISTANCE_UNIT_KEY, unit);
  } catch {
    // Ignore storage errors
  }
}

export function formatDistanceLabel(distanceMiles: number, unit: DistanceUnit): string {
  if (unit === 'km') {
    const km = distanceMiles * 1.60934;
    if (km < 0.25) return 'Very close';
    return `${km.toFixed(1)} km`;
  }
  if (distanceMiles < 0.2) return 'Very close';
  return `${distanceMiles.toFixed(1)} mi`;
}

export function hasSeenWelcomeTour(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(WELCOME_TOUR_KEY) === 'true';
  } catch {
    return true;
  }
}

export function markWelcomeTourSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WELCOME_TOUR_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Generates a deterministic 4-digit meetup verification code from a session ID
 * so both participants always see the same code without extra database writes.
 */
export function getMeetupMatchCode(sessionId: string): string {
  let hash = 0;
  for (let i = 0; i < sessionId.length; i += 1) {
    hash = (hash * 31 + sessionId.charCodeAt(i)) >>> 0;
  }
  const code = 1000 + (hash % 9000);
  return String(code);
}

/**
 * Builds a safe Google Maps walking directions URL to an approximate meetup area.
 */
export function buildMapsDirectionsUrl(
  coords?: { lat: number; lng: number } | null,
  fallbackSpot?: string,
): string | null {
  if (
    coords &&
    Number.isFinite(coords.lat) &&
    Number.isFinite(coords.lng)
  ) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      `${coords.lat.toFixed(4)},${coords.lng.toFixed(4)}`,
    )}&travelmode=walking`;
  }
  const trimmed = (fallbackSpot || '').trim();
  if (trimmed) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
  }
  return null;
}
