export type AlertKind = 'request' | 'message' | 'warning';

const SOUND_PREF_KEY = 'lendavolt_sound_alerts';
export const OVERHEAT_WARN_C = 40;
export const OVERHEAT_CRITICAL_C = 43;
export const SOS_BATTERY_PCT = 20;

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {
        // Autoplay policies may keep context suspended until user interacts
      });
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function loadSoundAlertsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundAlertsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Plays a gentle, zero-dependency Web Audio chime for in-app events.
 * Respects the user's sound alert toggle stored in localStorage.
 */
export function playAlertTone(kind: AlertKind): void {
  if (!loadSoundAlertsEnabled()) return;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      if (kind === 'warning') {
        navigator.vibrate([120, 80, 120]);
      } else {
        navigator.vibrate(60);
      }
    } catch {
      // Vibration may be blocked in some browsers
    }
  }

  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'closed') return;

  const now = ctx.currentTime;

  const playNote = (freq: number, startOffset: number, duration: number, volume = 0.08) => {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'warning' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.03);
    } catch {
      // Silently ignore audio synthesis errors
    }
  };

  if (kind === 'request') {
    playNote(587.33, 0, 0.16, 0.08);
    playNote(880, 0.13, 0.24, 0.09);
  } else if (kind === 'message') {
    playNote(659.25, 0, 0.14, 0.06);
  } else {
    playNote(440, 0, 0.16, 0.09);
    playNote(349.23, 0.18, 0.2, 0.09);
  }
}

export function getOverheatLevel(temperatureC?: number): 'none' | 'warm' | 'critical' {
  if (typeof temperatureC !== 'number' || !Number.isFinite(temperatureC)) {
    return 'none';
  }
  if (temperatureC >= OVERHEAT_CRITICAL_C) return 'critical';
  if (temperatureC >= OVERHEAT_WARN_C) return 'warm';
  return 'none';
}
