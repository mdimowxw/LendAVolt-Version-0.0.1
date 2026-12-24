import { useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
  updateProfile,
  reload,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowRight,
  Cable,
  CheckCircle2,
  Globe,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { auth, googleProvider } from '../lib/firebase';
import { LOCALE_OPTIONS, type AppLocale } from '../lib/i18n';
import { useI18n } from '../lib/I18nContext';
import {
  hasNativeGoogleAuthPlugin,
  isCapacitorNative,
  signInWithNativeGoogle,
} from '../lib/nativeGoogleAuth';
import { ONBOARDING_HERO_IMAGE } from '../data/communityHosts';
import { parseFirestoreErrorMessage } from '../lib/validation';
import { LegalDocsModal, type LegalTab } from './LegalDocsModal';

interface OnboardingAuthProps {
  currentUser: User | null;
  initialNotice?: string;
  onEmailVerified: () => void;
  onTosAccepted: () => void;
}

export function OnboardingAuth({
  currentUser,
  initialNotice = '',
  onEmailVerified,
  onTosAccepted,
}: OnboardingAuthProps) {
  const { locale, setLocale, t } = useI18n();
  const [mode, setMode] = useState<'welcome' | 'signin' | 'signup'>('welcome');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tosChecked, setTosChecked] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState(initialNotice);
  const [heroError, setHeroError] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  const handleGoogleSignIn = async () => {
    if (!tosChecked) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    const isNativeApk = isCapacitorNative();
    if (isNativeApk && !hasNativeGoogleAuthPlugin()) {
      setErrorMsg(
        'To enable Google Sign-In inside the Android APK, install @capacitor-firebase/authentication, add your SHA-1 & google-services.json in Firebase, and rebuild. Email Sign In / Sign Up works right now.',
      );
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      if (isNativeApk) {
        await signInWithNativeGoogle();
      } else {
        await signInWithPopup(auth, googleProvider);
      }
      onTosAccepted();
    } catch (err) {
      setErrorMsg(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tosChecked) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      if (mode === 'signup') {
        const trimmedName = displayName.trim();
        if (!trimmedName) {
          setErrorMsg('Please enter your display name.');
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: trimmedName });
        await sendEmailVerification(cred.user);
        onTosAccepted();
        setInfoMsg('Verification email sent. Check your inbox before entering LendAVolt.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onTosAccepted();
      }
    } catch (err) {
      setErrorMsg(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser) return;
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await sendEmailVerification(currentUser);
      setInfoMsg('Verification email resent. Check your inbox and spam folder.');
    } catch (err) {
      setErrorMsg(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!currentUser) return;
    setLoading(true);
    setErrorMsg('');
    try {
      await reload(currentUser);
      if (auth.currentUser?.emailVerified) {
        // Force-refresh cached JWT ID token so Firestore rules see email_verified: true immediately
        await auth.currentUser.getIdToken(true);
        onEmailVerified();
      } else {
        setInfoMsg('Email is not verified yet. Click the link in your inbox, then tap refresh again.');
      }
    } catch (err) {
      setErrorMsg(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Email verification gate for unverified password accounts
  if (currentUser && !currentUser.emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F4] dark:bg-[#070A08] p-6 pt-safe pb-safe">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-7 space-y-6">
          <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
            <MailCheck className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
              Verify your email
            </h1>
            <p className="text-sm leading-relaxed text-[#526357] dark:text-[#96A79B]">
              LendAVolt requires verified accounts so Nearby shows trusted members. We sent a link to{' '}
              <span className="font-medium text-[#0E1511] dark:text-[#ECF1ED]">
                {currentUser.email}
              </span>.
            </p>
          </div>
          {errorMsg && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}
          {infoMsg && (
            <p className="text-xs text-[#166534] dark:text-[#86EFAC] bg-[#22C55E]/10 rounded-xl px-3.5 py-2.5">
              {infoMsg}
            </p>
          )}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleRefreshVerification}
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#1EA850] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              I verified my email
            </button>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl bg-[#E9EFEA] dark:bg-[#18201B] text-[#0E1511] dark:text-[#ECF1ED] font-medium text-sm hover:bg-[#DDE6DF] dark:hover:bg-[#202B24] transition-colors cursor-pointer disabled:opacity-60"
            >
              Resend verification email
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full min-h-[44px] rounded-xl text-sm font-medium text-[#5A6B60] dark:text-[#8E9F93] hover:text-[#0E1511] dark:hover:text-[#ECF1ED] transition-colors cursor-pointer"
            >
              Sign out and use another account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F4] dark:bg-[#070A08] flex flex-col lg:grid lg:grid-cols-12">
      {/* Editorial photography panel */}
      <div className="relative lg:col-span-7 min-h-[260px] shrink-0 lg:min-h-screen overflow-hidden flex flex-col justify-end">
        {!heroError ? (
          <img
            src={ONBOARDING_HERO_IMAGE}
            alt="Two Android smartphones side by side ready to share battery power"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F1F15] via-[#0B120E] to-[#070A08]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070A08] via-[#070A08]/60 to-[#070A08]/25" />

        <div className="relative z-10 p-6 pt-[max(2.5rem,env(safe-area-inset-top))] lg:p-12 max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2.5 text-white">
            <BrandLogo sizeClass="w-9 h-9" />
            <span className="font-display text-xl font-bold tracking-tight">LendAVolt</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.1]">
            Share spare battery when someone nearby hits 1%.
          </h1>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
            A trusted community network for Android and iPhone users to coordinate safe USB-C wired or reverse wireless top-ups in public spaces.
          </p>
          <div className="pt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
              Verified profiles and trust ratings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cable className="w-4 h-4 text-[#22C55E]" />
              USB-C PD &amp; reverse wireless guidance
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#22C55E]" />
              Cross-platform Android &amp; iOS
            </span>
          </div>
        </div>
      </div>

      {/* Auth panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 pb-[max(3.5rem,env(safe-area-inset-bottom))] sm:p-10 lg:p-14">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex items-center justify-end">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#5A6B60] dark:text-[#8E9F93]">
              <Globe className="w-3.5 h-3.5 text-[#22C55E]" />
              <select
                aria-label="Language"
                value={locale}
                onChange={(e) => setLocale(e.target.value as AppLocale)}
                className="min-h-[34px] rounded-lg bg-white dark:bg-[#111713] border border-[#CFD9D1] dark:border-[#242F27] px-2 text-xs font-medium text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeName}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
              {mode === 'signup'
                ? t.createAccount
                : mode === 'signin'
                  ? t.welcomeBack
                  : t.getStarted}
            </h2>
            <p className="text-sm text-[#56685C] dark:text-[#93A498]">
              {mode === 'signup'
                ? 'Register to discover nearby helpers and share spare charge.'
                : mode === 'signin'
                  ? 'Sign in to check requests, battery preferences, and messages.'
                  : 'Sign in with a verified account to connect with real members nearby.'}
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-xs text-red-700 dark:text-red-300 leading-relaxed">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/25 px-4 py-3 text-xs text-[#166534] dark:text-[#86EFAC] leading-relaxed">
              {infoMsg}
            </div>
          )}

          {mode === 'welcome' ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#1EA850] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                {t.continueGoogle}
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="pt-2 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#DCE3DD] dark:bg-[#1E2721]" />
                <span className="text-xs text-[#64756A] dark:text-[#7E8F83]">or email</span>
                <div className="h-px flex-1 bg-[#DCE3DD] dark:bg-[#1E2721]" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('signin');
                  }}
                  className="min-h-[44px] rounded-xl bg-[#E9EFEA] dark:bg-[#151C18] text-[#0E1511] dark:text-[#ECF1ED] font-medium text-sm hover:bg-[#DCE5DE] dark:hover:bg-[#1C2520] transition-colors cursor-pointer"
                >
                  {t.signInBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('signup');
                  }}
                  className="min-h-[44px] rounded-xl border border-[#CBD6CE] dark:border-[#253028] text-[#0E1511] dark:text-[#ECF1ED] font-medium text-sm hover:bg-[#E9EFEA] dark:hover:bg-[#151C18] transition-colors cursor-pointer"
                >
                  {t.signUpBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div className="space-y-1">
                  <label htmlFor="lv-name" className="block text-xs font-medium text-[#47594D] dark:text-[#9AA99E]">
                    Display name
                  </label>
                  <input
                    id="lv-name"
                    type="text"
                    required
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Jordan Taylor"
                    className="w-full min-h-[46px] rounded-xl bg-white dark:bg-[#111713] border border-[#CFD9D1] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] placeholder:text-[#86968B] focus:outline-none focus:border-[#22C55E]"
                  />
                </div>
              )}
              <div className="space-y-1">
                <label htmlFor="lv-email" className="block text-xs font-medium text-[#47594D] dark:text-[#9AA99E]">
                  Email address
                </label>
                <input
                  id="lv-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[46px] rounded-xl bg-white dark:bg-[#111713] border border-[#CFD9D1] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] placeholder:text-[#86968B] focus:outline-none focus:border-[#22C55E]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lv-password" className="block text-xs font-medium text-[#47594D] dark:text-[#9AA99E]">
                  Password
                </label>
                <input
                  id="lv-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full min-h-[46px] rounded-xl bg-white dark:bg-[#111713] border border-[#CFD9D1] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] placeholder:text-[#86968B] focus:outline-none focus:border-[#22C55E]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-sm hover:bg-[#1EA850] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'signup'
                    ? 'Create account & send verification'
                    : 'Sign in'}
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('welcome');
                  }}
                  className="text-[#5A6B60] dark:text-[#8E9F93] hover:text-[#0E1511] dark:hover:text-[#ECF1ED] cursor-pointer min-h-[36px]"
                >
                  Back to options
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode(mode === 'signup' ? 'signin' : 'signup');
                  }}
                  className="font-medium text-[#16A34A] dark:text-[#4ADE80] hover:underline cursor-pointer min-h-[36px]"
                >
                  {mode === 'signup' ? 'Have an account? Sign in' : 'Need an account? Sign up'}
                </button>
              </div>
            </form>
          )}

          {/* Terms consent */}
          <label className="flex items-start gap-2.5 text-xs text-[#5A6B60] dark:text-[#8E9F93] cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={tosChecked}
              onChange={(e) => setTosChecked(e.target.checked)}
              className="mt-0.5 accent-[#22C55E] w-4 h-4 shrink-0"
            />
            <span>
              I accept the LendAVolt{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setLegalTab('terms');
                }}
                className="font-semibold text-[#16A34A] dark:text-[#4ADE80] underline cursor-pointer"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setLegalTab('privacy');
                }}
                className="font-semibold text-[#16A34A] dark:text-[#4ADE80] underline cursor-pointer"
              >
                Privacy Policy
              </button>
              . Approximate location is only shared when I turn it on.
            </span>
          </label>

          <div className="pt-2 border-t border-[#E0E7E1] dark:border-[#1B231E] flex items-start gap-2 text-[11px] leading-relaxed text-[#65766B] dark:text-[#7E9084]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0 mt-0.5" />
            <span>
              Power sharing depends on device hardware (USB-C PD or reverse wireless charging). LendAVolt coordinates safe meetups, thresholds, and compatibility.
            </span>
          </div>
        </div>
      </div>

      {legalTab && (
        <LegalDocsModal initialTab={legalTab} onClose={() => setLegalTab(null)} />
      )}
    </div>
  );
}
