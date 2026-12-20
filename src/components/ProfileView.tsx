import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  LogOut,
  Moon,
  Save,
  Shield,
  Star,
  Sun,
} from 'lucide-react';
import { AvatarImage } from './AvatarImage';
import { estimateBatteryCapacityMah, getTrustLabel } from '../lib/deviceBattery';
import { GEAR_OPTIONS, sanitizeGearList } from '../lib/gear';
import {
  clampNumber,
  sanitizeText,
  sanitizeUsername,
  VALIDATION_LIMITS,
} from '../lib/validation';
import type {
  GearOption,
  MemberProfile,
  PlatformType,
  PrivateAccountSettings,
  TrustFeedback,
} from '../types/models';

interface ProfileViewProps {
  profile: MemberProfile;
  privateSettings: PrivateAccountSettings | null;
  reviews: TrustFeedback[];
  isDark: boolean;
  onToggleTheme: () => void;
  onSaveProfile: (patch: Partial<MemberProfile>) => Promise<void>;
  onSavePrivate: (patch: Partial<PrivateAccountSettings>) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfileView({
  profile,
  privateSettings,
  reviews,
  isDark,
  onToggleTheme,
  onSaveProfile,
  onSavePrivate,
  onSignOut,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || '');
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
        photoUrl: sanitizeText(photoUrl, VALIDATION_LIMITS.photoUrlMax),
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
            src={photoUrl || profile.photoUrl}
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
            {isDark ? 'Light mode' : 'OLED dark'}
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="min-h-[44px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-[#526458] dark:text-[#98A89D] text-xs font-medium inline-flex items-center gap-1.5 hover:text-red-500 hover:border-red-500/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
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
            Edit profile &amp; visibility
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

          <label className="block space-y-1 text-xs text-[#54665A] dark:text-[#92A397]">
            <span>Profile photo URL (optional)</span>
            <input
              type="url"
              maxLength={VALIDATION_LIMITS.photoUrlMax}
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] rounded-xl bg-[#F6F8F6] dark:bg-[#131915] border border-[#D4DDD6] dark:border-[#242F27] px-3.5 text-sm text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
            />
          </label>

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
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>

        {/* Reputation & feedback */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0E1511] dark:text-[#ECF1ED]">
            Trust &amp; reviews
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
      </div>
    </div>
  );
}
