export const VALIDATION_LIMITS = {
  displayNameMax: 60,
  usernameMin: 2,
  usernameMax: 32,
  bioMax: 220,
  deviceModelMax: 80,
  meetupNoteMax: 240,
  meetupSpotMax: 160,
  messageMax: 500,
  commentMax: 400,
  issueMax: 400,
  areaLabelMax: 80,
  emailMax: 180,
  photoUrlMax: 40000,
  photoUrlHttpMax: 500,
  batteryCapacityMin: 1000,
  batteryCapacityMax: 20000,
} as const;

export const USERNAME_PATTERN = /^[a-zA-Z0-9_.]+$/;
const SAFE_DATA_IMAGE_PATTERN = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;
const SAFE_HTTP_OR_ASSET_PATTERN = /^(https?:\/\/|\/src\/|\/assets\/)/;

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizePhotoUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (
    trimmed.length <= VALIDATION_LIMITS.photoUrlMax &&
    SAFE_DATA_IMAGE_PATTERN.test(trimmed)
  ) {
    return trimmed;
  }
  if (
    trimmed.length <= VALIDATION_LIMITS.photoUrlHttpMax &&
    SAFE_HTTP_OR_ASSET_PATTERN.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

export function sanitizeUsername(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_.]/g, '').toLowerCase();
  if (cleaned.length < VALIDATION_LIMITS.usernameMin) {
    return 'voltuser';
  }
  return cleaned.slice(0, VALIDATION_LIMITS.usernameMax);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function formatRelativeTime(value: unknown): string {
  if (!value) return 'Just now';
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  }
  if (!date) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function parseFirestoreErrorMessage(err: unknown): string {
  if (!err) return 'Something went wrong.';
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'Daily database quota reached. It resets at midnight Pacific.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return 'Permission denied. Please confirm your email is verified and try again.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Enable this sign-in method in Firebase Console under Authentication → Sign-in method.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Google Sign-In cannot run from this app domain yet. Use Email Sign In / Sign Up in the APK, or add localhost under Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'The sign-in popup was blocked by your browser or Android WebView. Use Email Sign In / Sign Up instead.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window closed before completing.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Invalid email or password.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try signing in.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Please choose a password with at least 6 characters.';
  }
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch {
    // Plain error message
  }
  return raw.slice(0, 180);
}
