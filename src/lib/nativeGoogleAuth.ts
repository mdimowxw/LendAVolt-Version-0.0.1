import { GoogleAuthProvider, signInWithCredential, type UserCredential } from 'firebase/auth';
import { auth } from './firebase';

interface NativeGoogleCredential {
  idToken?: string;
  accessToken?: string;
}

interface NativeFirebaseAuthPlugin {
  signInWithGoogle?: (options?: {
    skipNativeAuth?: boolean;
  }) => Promise<{ credential?: NativeGoogleCredential }>;
  signOut?: () => Promise<void>;
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      FirebaseAuthentication?: NativeFirebaseAuthPlugin;
    };
  };
}

export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as CapacitorWindow).Capacitor?.isNativePlatform?.());
}

export function hasNativeGoogleAuthPlugin(): boolean {
  if (typeof window === 'undefined') return false;
  const plugin = (window as CapacitorWindow).Capacitor?.Plugins?.FirebaseAuthentication;
  return Boolean(plugin && typeof plugin.signInWithGoogle === 'function');
}

export async function signInWithNativeGoogle(): Promise<UserCredential> {
  const plugin = (window as CapacitorWindow).Capacitor?.Plugins?.FirebaseAuthentication;
  if (!plugin || typeof plugin.signInWithGoogle !== 'function') {
    throw new Error(
      'Native Google Sign-In plugin is not installed in this APK yet. Install @capacitor-firebase/authentication, add google-services.json + SHA-1 in Firebase, then rebuild.',
    );
  }

  const result = await plugin.signInWithGoogle({ skipNativeAuth: true });
  const idToken = result?.credential?.idToken;
  const accessToken = result?.credential?.accessToken;

  if (!idToken) {
    throw new Error(
      'Google Sign-In did not return an ID token. Double-check your SHA-1 fingerprint and google-services.json in Firebase Console.',
    );
  }

  const credential = GoogleAuthProvider.credential(idToken, accessToken);
  return signInWithCredential(auth, credential);
}

export async function signOutNativeGoogleIfPresent(): Promise<void> {
  if (typeof window === 'undefined') return;
  const plugin = (window as CapacitorWindow).Capacitor?.Plugins?.FirebaseAuthentication;
  if (!plugin || typeof plugin.signOut !== 'function') return;
  try {
    await plugin.signOut();
  } catch {
    // Ignore native sign-out errors
  }
}
