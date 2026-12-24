import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Award,
  Ban,
  Bell,
  Bug,
  Camera,
  Check,
  CheckCircle2,
  Coffee,
  Compass,
  ExternalLink,
  FileText,
  Globe,
  Info,
  LifeBuoy,
  Lock,
  LogOut,
  Moon,
  Palette,
  Ruler,
  Save,
  Share2,
  Shield,
  Star,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react';
import { AboutAppModal } from './AboutAppModal';
import { AvatarImage } from './AvatarImage';
import { BugReportModal } from './BugReportModal';
import { DeleteAccountModal } from './DeleteAccountModal';
import { LegalDocsModal } from './LegalDocsModal';
import { SupportContactsModal } from './SupportContactsModal';
import { playAlertTone } from '../lib/alerts';
import type { DistanceUnit } from '../lib/prefs';
import { LOCALE_OPTIONS, type AppLocale } from '../lib/i18n';
import { useI18n } from '../lib/I18nContext';
import { computeHelperStats } from '../lib/badges';
import { estimateBatteryCapacityMah, getTrustLabel } from '../lib/deviceBattery';
import { GEAR_OPTIONS, sanitizeGearList } from '../lib/gear';
import { processProfilePhotoFile } from '../lib/imageUtils';
import { ACCENT_SCHEMES, SUPPORT_CONTACTS, type AccentScheme } from '../lib/theme';
import {
  clampNumber,
  sanitizePhotoUrl,
  sanitizeText,
  sanitizeUsername,
  VALIDATION_LIMITS,
} from '../lib/validation';
import type {
  BugReportCategory,
  GearOption,
  MemberProfile,
  PlatformType,
  PowerSession,
  PrivateAccountSettings,
  TrustFeedback,
} from '../types/models';

interface ProfileViewProps {
  profile: MemberProfile;
  privateSettings: PrivateAccountSettings | null;
  reviews: TrustFeedback[];
  sessions?: PowerSession[];
  blockedUserIds?: string[];
  isDark: boolean;
  accentScheme: AccentScheme;
  soundAlertsEnabled?: boolean;
  distanceUnit?: DistanceUnit;
  onToggleTheme: () => void;
  onChangeAccent: (scheme: AccentScheme) => void;
  onToggleSoundAlerts?: (enabled: boolean) => void;
  onChangeDistanceUnit?: (unit: DistanceUnit) => void;
  onOpenWelcomeTour?: () => void;
  onSaveProfile: (patch: Partial<MemberProfile>) => Promise<void>;
  onSavePrivate: (patch: Partial<PrivateAccountSettings>) => Promise<void>;
  onUnblockUser?: (targetUid: string) => Promise<void>;
  onSubmitBugReport?: (payload: {
    category: BugReportCategory;
    description: string;
    deviceInfo: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onDeleteAccount: (password?: string) => Promise<void>;
  userEmail?: string | null;
  hasPasswordProvider: boolean;
  hasGoogleProvider: boolean;
}

export function ProfileView({
  profile,
  privateSettings,
  reviews,
  sessions = [],
  blockedUserIds = [],
  isDark,
  accentScheme,
  soundAlertsEnabled = true,
  distanceUnit = 'km',
  onToggleTheme,
  onChangeAccent,
  onToggleSoundAlerts,
  onChangeDistanceUnit,
  onOpenWelcomeTour,
  onSaveProfile,
  onSavePrivate,
  onUnblockUser,
  onSubmitBugReport,
  onSignOut,
  onDeleteAccount,
  userEmail,
  hasPasswordProvider,
  hasGoogleProvider,
}: ProfileViewProps) {
  const { locale, setLocale, t } = useI18n();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || '');
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [photoNotice, setPhotoNotice] = useState('');
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [bio, setBio] = useState(profile.bio || '');
  const [deviceModel, setDeviceModel] = useState(profile.deviceModel || '');
  const [batteryCapacityMah, setBatteryCapacityMah] = useState(
    String(profile.batteryCapacityMah || estimateBatteryCapacityMah(profile.deviceModel)),
  );
  const [osPlatform, setOsPlatform] = useState<PlatformType>(profile.osPlatform);
  const [supportsReverseWireless, setSupportsReverseWireless] = useState(
    profile.supportsReverseWireless,
  );
  const [supportsUsbCPd, setSupportsUsbCPd] = useState(profile.supportsUsbCPd);
  const [offeredGear, setOfferedGear] = useState<GearOption[]>(
    sanitizeGearList(profile.offeredGear),
  );
  const [showDeviceInfo, setShowDeviceInfo] = useState(profile.showDeviceInfo);
  const [showBatteryPct, setShowBatteryPct] = useState(profile.showBatteryPct);
  const [locationEnabled, setLocationEnabled] = useState(
    privateSettings?.locationSharingEnabled ?? false,
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showSupportContacts, setShowSupportContacts] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showBugReportModal, setShowBugReportModal] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [unblockingUid, setUnblockingUid] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const helperStats = computeHelperStats(sessions, profile, reviews);

  const handleShareApp = async () => {
    const shareUrl =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : 'https://lendavolt.app';
    const shareText =
      'Join me on LendAVolt — a community app for sharing spare phone battery in safe public places!';
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'LendAVolt',
          text: shareText,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // User cancelled native share sheet or browser denied it; try clipboard fallback
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        setInviteCopied(true);
        window.setTimeout(() => setInviteCopied(false), 3000);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so selecting the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;
    setPhotoProcessing(true);
    setPhotoError('');
    setPhotoNotice('');
    setSavedNotice('');
    try {
      const dataUrl = await processProfilePhotoFile(file);
      setPhotoUrl(dataUrl);
      setPhotoNotice('Photo selected — tap Save changes below to update your profile.');
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Unable to load the selected image.',
      );
    } finally {
      setPhotoProcessing(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoUrl('');
    setPhotoError('');
    setPhotoNotice('Photo removed — tap Save changes below to apply.');
    setSavedNotice('');
  };

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
      : profile.trustScore;
  const reviewCount = Math.max(profile.reviewCount, reviews.length);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSavedNotice('');
    try {
      const parsedCap = Number(batteryCapacityMah);
      const validCap = clampNumber(
        Number.isFinite(parsedCap) && parsedCap > 0
          ? parsedCap
          : estimateBatteryCapacityMah(deviceModel),
        VALIDATION_LIMITS.batteryCapacityMin,
        VALIDATION_LIMITS.batteryCapacityMax,
      );
      await onSaveProfile({
        displayName: sanitizeText(displayName, VALIDATION_LIMITS.displayNameMax) || profile.displayName,
        username: sanitizeUsername(username),
        photoUrl: sanitizePhotoUrl(photoUrl),
        bio: sanitizeText(bio, VALIDATION_LIMITS.bioMax),
        deviceModel: sanitizeText(deviceModel, VALIDATION_LIMITS.deviceModelMax),
        batteryCapacityMah: validCap,
        osPlatform,
        supportsReverseWireless,
        supportsUsbCPd,
        offeredGear,
        showDeviceInfo,
        showBatteryPct,
      });
      await onSavePrivate({ locationSharingEnabled: locationEnabled });
      setPhotoNotice('');
      setPhotoError('');
      setSavedNotice('Profile saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header summary */}
      <div className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <AvatarImage
            src={photoUrl}
            name={displayName || profile.displayName}
            sizeClass="w-16 h-16"
            textClass="text-lg"
          />
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <h1 className="text-xl font-bold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                {profile.displayName}
              </h1>
              {profile.isEmailVerified && (
                <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" aria-label="Verified" />
              )}
            </div>
            <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] truncate">
              @{profile.username} · {privateSettings?.email || 'Verified account'}
            </p>
            <p className="text-xs text-[#3C4D42] dark:text-[#B4C4B9] tabular-nums">
              {getTrustLabel(avgRating, reviewCount)}
              {reviewCount > 0 ? ` · ${avgRating.toFixed(1)}/5 (${reviewCount})` : ''} ·{' '}
              {profile.completedSessions} completed sessions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] px-4 rounded-xl bg-[#EDF2EE] dark:bg-[#17201B] text-[#0E1511] dark:text-[#ECF1ED] text-xs font-medium inline-flex items-center gap-2 hover:bg-[#E0E8E2] dark:hover:bg-[#1E2A23] transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isDark ? t.lightMode : t.darkMode}
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="min-h-[44px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#526458] dark:text-[#98A89D] text-xs font-medium inline-flex items-center gap-1.5 hover:text-red-500 hover:border-red-500/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t.signOut}
          </button>
        </div>
      </div>

      {/* Edit form + Reviews */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-5"
        >
          <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
            {t.editProfileTitle}
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Display name</span>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.displayNameMax}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
              />
            </label>
            <label className="space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Username</span>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.usernameMax}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-[#54665A] dark:text-[#92A397]">
              Profile photo
            </p>
            <div className="rounded-2xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5">
              <AvatarImage
                src={photoUrl}
                name={displayName || profile.displayName}
                sizeClass="w-14 h-14"
                textClass="text-base"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoSelected(e)}
                  className="hidden"
                  aria-label="Choose profile photo from device"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={photoProcessing}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-4 rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-xs inline-flex items-center gap-1.5 hover:bg-[#1EA850] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {photoProcessing
                      ? 'Processing...'
                      : photoUrl
                        ? 'Change photo'
                        : 'Choose from device'}
                  </button>
                  {photoUrl && (
                    <button
                      type="button"
                      disabled={photoProcessing}
                      onClick={handleRemovePhoto}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#526458] dark:text-[#98A89D] text-xs font-medium inline-flex items-center gap-1.5 hover:text-red-500 hover:border-red-500/40 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#64756A] dark:text-[#7E9084] leading-relaxed">
                  Pick a photo from your gallery, camera, or files. It is automatically cropped and resized for fast loading.
                </p>
              </div>
            </div>
            {photoError && (
              <p className="text-[11px] text-red-600 dark:text-red-400">{photoError}</p>
            )}
            {photoNotice && (
              <p className="text-[11px] text-[#166534] dark:text-[#86EFAC]">{photoNotice}</p>
            )}
          </div>

          <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
            <span>Short bio</span>
            <textarea
              rows={2}
              maxLength={VALIDATION_LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Let nearby members know what cables you carry or typical meetup spots."
              className="w-full rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] p-3 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E] resize-none"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Device model</span>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.deviceModelMax}
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                placeholder="e.g. Samsung Galaxy A05s"
                className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
              />
            </label>
            <label className="space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
              <span>Operating system</span>
              <select
                value={osPlatform}
                onChange={(e) => setOsPlatform(e.target.value as PlatformType)}
                className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
              >
                <option value="android">Android</option>
                <option value="ios">iPhone (iOS)</option>
              </select>
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#54665A] dark:text-[#92A397]">
              <label htmlFor="profile-battery-cap">Total battery capacity (mAh)</label>
              <button
                type="button"
                onClick={() =>
                  setBatteryCapacityMah(String(estimateBatteryCapacityMah(deviceModel)))
                }
                className="text-[11px] font-medium text-[#16A34A] dark:text-[#4ADE80] hover:underline cursor-pointer"
              >
                Match device model
              </button>
            </div>
            <input
              id="profile-battery-cap"
              type="number"
              min={VALIDATION_LIMITS.batteryCapacityMin}
              max={VALIDATION_LIMITS.batteryCapacityMax}
              value={batteryCapacityMah}
              onChange={(e) => setBatteryCapacityMah(e.target.value)}
              placeholder="e.g. 5000"
              className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-sm font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
            />
            <p className="text-[11px] text-[#64756A] dark:text-[#7E9084] leading-relaxed">
              Android webviews share live percentage and charging state automatically, but cannot read your battery&apos;s hardware mAh spec directly. Set it once here for accurate shareable mAh estimates.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E7EDE8] dark:border-[#1A221D]">
            <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
              Spare gear &amp; chargers I can lend
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {GEAR_OPTIONS.map((gear) => {
                const selected = offeredGear.includes(gear.id);
                return (
                  <button
                    key={gear.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setOfferedGear((prev) =>
                        prev.includes(gear.id)
                          ? prev.filter((g) => g !== gear.id)
                          : [...prev, gear.id],
                      )
                    }
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer text-left truncate ${
                      selected
                        ? 'bg-[#22C55E] border-[#22C55E] text-[#051B0C] font-semibold'
                        : 'bg-[#F6F8F6] dark:bg-[#131915] border-[#D4DDD6] dark:border-[#242F27] text-[#4C5E52] dark:text-[#9AA99E]'
                    }`}
                  >
                    {gear.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E7EDE8] dark:border-[#1A221D]">
            <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#22C55E]" />
              Hardware &amp; privacy toggles
            </p>
            {[
              {
                label: 'Supports reverse wireless charging',
                checked: supportsReverseWireless,
                onChange: setSupportsReverseWireless,
              },
              {
                label: 'Supports wired USB-C power delivery',
                checked: supportsUsbCPd,
                onChange: setSupportsUsbCPd,
              },
              {
                label: 'Show device model to nearby users',
                checked: showDeviceInfo,
                onChange: setShowDeviceInfo,
              },
              {
                label: 'Show live battery percentage on Nearby',
                checked: showBatteryPct,
                onChange: setShowBatteryPct,
              },
              {
                label: 'Share approximate area on Nearby map',
                checked: locationEnabled,
                onChange: setLocationEnabled,
              },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between gap-3 py-1.5 text-xs text-[#3C4D42] dark:text-[#B4C4B9] cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="w-4 h-4 accent-[#22C55E] shrink-0"
                />
              </label>
            ))}
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}
          {savedNotice && (
            <p className="text-xs text-[#166534] dark:text-[#86EFAC] bg-[#22C55E]/10 rounded-xl px-3 py-2">
              {savedNotice}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-[#22C55E] text-[#051B0C] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#1EA850] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? t.saving : t.saveChanges}
          </button>
        </form>

        {/* Appearance, Support Contacts square tile & Reputation */}
        <div className="lg:col-span-5 space-y-5">
          {/* About & Contact Us tiles */}
          <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-5 space-y-4">
            <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
              {t.aboutContactTitle}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowSupportContacts(true)}
                className="min-h-[132px] w-full rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#222C25] hover:border-[#22C55E] p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center">
                  <LifeBuoy className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                    Support Contacts
                  </p>
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                    GitHub, IG &amp; email
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="min-h-[132px] w-full rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#222C25] hover:border-[#22C55E] p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center">
                  <Info className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                    Why LendAVolt?
                  </p>
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                    Our mission &amp; story
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowBugReportModal(true)}
                disabled={!onSubmitBugReport}
                className="min-h-[132px] w-full rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#222C25] hover:border-[#22C55E] p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors cursor-pointer disabled:opacity-50"
              >
                <div className="w-11 h-11 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center">
                  <Bug className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                    Report a Bug
                  </p>
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                    Issues &amp; feedback
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowLegalModal(true)}
                className="min-h-[132px] w-full rounded-2xl bg-[#F4F7F5] dark:bg-[#141B17] border border-[#DCE3DD] dark:border-[#222C25] hover:border-[#22C55E] p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                    Privacy &amp; Terms
                  </p>
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                    Data &amp; safety rules
                  </p>
                </div>
              </button>
            </div>
          </section>

          {/* Helper badges & impact */}
          <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-2">
                <Award className="w-4 h-4 text-[#22C55E]" />
                {t.helperBadgesTitle}
              </h2>
              <span className="text-xs font-mono font-semibold tabular-nums text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                {helperStats.totalMahShared.toLocaleString()} mAh
              </span>
            </div>
            <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
              {helperStats.unlockedCount} of {helperStats.badges.length} badges unlocked · Estimated total shared based on completed sessions.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {helperStats.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-2xl p-3 border space-y-1 ${
                    badge.unlocked
                      ? 'bg-[#EAF5EE] dark:bg-[#122118] border-[#22C55E]/35'
                      : 'bg-[#F6F8F6] dark:bg-[#131915] border-[#DCE3DD] dark:border-[#1F2922] opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] truncate">
                      {badge.label}
                    </p>
                    {badge.unlocked ? (
                      <Award className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#4ADE80] shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 text-[#809286] shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] font-mono tabular-nums text-[#5A6B60] dark:text-[#8E9F93]">
                    {badge.progressLabel}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Color scheme customization */}
          <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#22C55E]" />
                {t.colorSchemeTitle}
              </h2>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
                Customize your accent color. Saved automatically on this device.
              </p>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {ACCENT_SCHEMES.map((scheme) => {
                const selected = accentScheme === scheme.id;
                return (
                  <button
                    key={scheme.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={scheme.label}
                    onClick={() => onChangeAccent(scheme.id)}
                    className={`rounded-2xl p-2 flex flex-col items-center gap-1.5 border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#0E1511] dark:border-[#ECF1ED] bg-[#F2F6F3] dark:bg-[#17201B]'
                        : 'border-[#DCE3DD] dark:border-[#202B24] hover:border-[#8FA395]'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-full shrink-0"
                      style={{ backgroundColor: scheme.primary }}
                    />
                    <span className="text-[10px] font-medium text-[#4C5E52] dark:text-[#A4B3A9] truncate max-w-full">
                      {scheme.label.split(' ')[1] || scheme.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E7EDE8] dark:border-[#1A221D] flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <label
                  htmlFor="profile-language-select"
                  className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5 text-[#22C55E]" />
                  {t.languageLabel}
                </label>
                <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                  {t.languageHint}
                </p>
              </div>
              <select
                id="profile-language-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value as AppLocale)}
                className="min-h-[36px] px-3 rounded-xl bg-[#EDF2EE] dark:bg-[#17201B] border border-[#CBD6CE] dark:border-[#26322A] text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E] cursor-pointer shrink-0"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeName} ({opt.shortLabel})
                  </option>
                ))}
              </select>
            </div>

            {onToggleSoundAlerts && (
              <div className="pt-3 border-t border-[#E7EDE8] dark:border-[#1A221D] flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-[#22C55E]" />
                    {t.soundAlertsLabel}
                  </p>
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                    {t.soundAlertsHint}
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={soundAlertsEnabled}
                  onClick={() => {
                    const next = !soundAlertsEnabled;
                    onToggleSoundAlerts(next);
                    if (next) {
                      window.setTimeout(() => playAlertTone('message'), 50);
                    }
                  }}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                    soundAlertsEnabled
                      ? 'bg-[#22C55E] text-[#051B0C]'
                      : 'bg-[#EDF2EE] dark:bg-[#17201B] text-[#526458] dark:text-[#98A89D]'
                  }`}
                >
                  {soundAlertsEnabled ? 'On' : 'Off'}
                </button>
              </div>
            )}

            {onChangeDistanceUnit && (
              <div className="pt-3 border-t border-[#E7EDE8] dark:border-[#1A221D] flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-[#22C55E]" />
                    {t.distanceUnitsLabel}
                  </p>
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                    {t.distanceUnitsHint}
                  </p>
                </div>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#EDF2EE] dark:bg-[#151C18] shrink-0">
                  {(['km', 'mi'] as DistanceUnit[]).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      aria-pressed={distanceUnit === unit}
                      onClick={() => onChangeDistanceUnit(unit)}
                      className={`min-h-[30px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        distanceUnit === unit
                          ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C]'
                          : 'text-[#526458] dark:text-[#93A498]'
                      }`}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {onOpenWelcomeTour && (
              <div className="pt-3 border-t border-[#E7EDE8] dark:border-[#1A221D] flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#22C55E]" />
                    {t.welcomeTourLabel}
                  </p>
                  <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">
                    {t.welcomeTourHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenWelcomeTour}
                  className="min-h-[34px] px-3 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-xs font-medium text-[#0E1511] dark:text-[#ECF1ED] hover:border-[#22C55E] transition-colors cursor-pointer shrink-0"
                >
                  {t.viewTourBtn}
                </button>
              </div>
            )}
          </section>

          {/* Reputation & feedback */}
          <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
              {t.trustReviewsTitle}
            </h2>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3">
                <p className="text-lg font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                  {profile.completedSessions}
                </p>
                <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">Completed</p>
              </div>
              <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3">
                <p className="text-lg font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                  {profile.cancelledSessions}
                </p>
                <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">Cancelled</p>
              </div>
              <div className="rounded-2xl bg-[#F2F6F3] dark:bg-[#141B17] p-3">
                <p className="text-lg font-bold font-mono tabular-nums text-[#0E1511] dark:text-[#ECF1ED]">
                  {profile.reportedIssues}
                </p>
                <p className="text-[11px] text-[#5A6B60] dark:text-[#8E9F93]">Issues</p>
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] py-4">
                No community feedback yet. Your trust rating builds automatically after completing battery-sharing sessions.
              </p>
            ) : (
              <div className="divide-y divide-[#E7EDE8] dark:divide-[#1A221D]">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                        {rev.reviewerName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-500">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {rev.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4C5E52] dark:text-[#96A89C]">
                      {rev.comment || 'Positive session.'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Blocked users */}
          {blockedUserIds.length > 0 && onUnblockUser && (
            <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-2">
                  <Ban className="w-4 h-4 text-red-500" />
                  Blocked users ({blockedUserIds.length})
                </h2>
              </div>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
                Blocked members are hidden from your Nearby map and pending requests. Only you can see this list.
              </p>
              <div className="divide-y divide-[#E7EDE8] dark:divide-[#1A221D]">
                {blockedUserIds.map((blockedId) => (
                  <div
                    key={blockedId}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <span className="text-xs font-mono text-[#3C4D42] dark:text-[#B4C4B9] truncate">
                      Member {blockedId.slice(0, 8)}…
                    </span>
                    <button
                      type="button"
                      disabled={unblockingUid === blockedId}
                      onClick={async () => {
                        setUnblockingUid(blockedId);
                        try {
                          await onUnblockUser(blockedId);
                        } finally {
                          setUnblockingUid(null);
                        }
                      }}
                      className="min-h-[34px] px-3 rounded-lg border border-[#CBD6CE] dark:border-[#26322A] text-xs font-medium text-[#0E1511] dark:text-[#ECF1ED] hover:border-[#22C55E] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {unblockingUid === blockedId ? 'Unblocking...' : 'Unblock'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Delete account */}
          <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-red-500/25 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  {t.deleteAccountTitle}
                </h2>
                <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
                  Permanently remove your LendAVolt profile, settings, and login. You will be asked to enter a verification code first.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-red-500/10 hover:bg-red-600 text-red-600 dark:text-red-400 hover:text-white border border-red-500/30 font-semibold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete account permanently</span>
            </button>
          </section>

          {/* Share LendAVolt invite card */}
          <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#22C55E]/15 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  {t.inviteFriendsTitle}
                </h2>
                <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
                  More members means faster help nearby. Share LendAVolt with classmates, friends, or your local community.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleShareApp()}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#22C55E] hover:bg-[#1EA850] text-[#051B0C] font-semibold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
            >
              {inviteCopied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{t.copiedLink}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>{t.shareLendAVolt}</span>
                </>
              )}
            </button>
          </section>

          {/* Support the creator */}
          <section className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FFDD00]/20 text-[#9A6700] dark:text-[#FFDD00] flex items-center justify-center shrink-0">
                <Coffee className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
                  {t.supportWorkTitle}
                </h2>
                <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
                  LendAVolt is free and built by a student developer. If it helped you stay charged, consider buying me a coffee.
                </p>
              </div>
            </div>
            <a
              href={SUPPORT_CONTACTS.buyMeACoffeeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#FFDD00] hover:bg-[#F5D300] text-[#111111] font-semibold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <Coffee className="w-4 h-4" />
              <span>{t.buyMeACoffee}</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          </section>
        </div>
      </div>

      {showSupportContacts && (
        <SupportContactsModal onClose={() => setShowSupportContacts(false)} />
      )}
      {showAboutModal && (
        <AboutAppModal onClose={() => setShowAboutModal(false)} />
      )}
      {showBugReportModal && onSubmitBugReport && (
        <BugReportModal
          defaultDeviceInfo={profile.deviceModel || ''}
          onClose={() => setShowBugReportModal(false)}
          onSubmit={onSubmitBugReport}
        />
      )}
      {showLegalModal && (
        <LegalDocsModal onClose={() => setShowLegalModal(false)} />
      )}
      {showDeleteModal && (
        <DeleteAccountModal
          email={userEmail || privateSettings?.email}
          hasPasswordProvider={hasPasswordProvider}
          hasGoogleProvider={hasGoogleProvider}
          onClose={() => setShowDeleteModal(false)}
          onConfirmDelete={onDeleteAccount}
        />
      )}
    </div>
  );
}
