import { useEffect, useMemo, useState } from 'react';
import {
  Battery,
  Cable,
  CheckCircle2,
  List,
  MapPin,
  Plug,
  Search,
  Star,
  Wifi,
  X,
} from 'lucide-react';
import { AvatarImage } from './AvatarImage';
import { NearbyMap } from './NearbyMap';
import { getGearLabel, getGearShortLabel, sanitizeGearList } from '../lib/gear';
import { useI18n } from '../lib/I18nContext';
import type { MemberProfile } from '../types/models';

type SortMode = 'closest' | 'trust' | 'battery';
type MethodFilter = 'all' | 'gear' | 'wireless' | 'wired';

interface NearbyViewProps {
  members: MemberProfile[];
  center: { lat: number; lng: number };
  locating: boolean;
  locationNotice: string;
  isDark: boolean;
  quotaExceeded: boolean;
  sosResetSignal?: number;
  favoriteIds?: string[];
  onToggleFavorite?: (uid: string) => void;
  onRequestLocation: () => void;
  onSelectMember: (member: MemberProfile) => void;
}

export function NearbyView({
  members,
  center,
  locating,
  locationNotice,
  isDark,
  quotaExceeded,
  sosResetSignal = 0,
  favoriteIds = [],
  onToggleFavorite,
  onRequestLocation,
  onSelectMember,
}: NearbyViewProps) {
  const { t } = useI18n();
  const [availableOnly, setAvailableOnly] = useState(true);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [hideSamples, setHideSamples] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('closest');
  const [methodFilter, setMethodFilter] = useState<MethodFilter>('all');
  const [mobileView, setMobileView] = useState<'list' | 'map'>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (sosResetSignal > 0) {
      setAvailableOnly(true);
      setFavoritesOnly(false);
      setSortMode('closest');
      setMethodFilter('all');
      setSearchQuery('');
      setHideSamples(false);
    }
  }, [sosResetSignal]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let items = [...members];
    if (favoritesOnly) {
      items = items.filter((m) => favoriteIds.includes(m.uid));
    }
    if (hideSamples) {
      items = items.filter((m) => !m.isSampleHost);
    }
    if (availableOnly) {
      items = items.filter((m) => m.availableForSharing);
    }
    if (methodFilter === 'gear') {
      items = items.filter((m) => sanitizeGearList(m.offeredGear).length > 0);
    } else if (methodFilter === 'wireless') {
      items = items.filter((m) => m.supportsReverseWireless);
    } else if (methodFilter === 'wired') {
      items = items.filter((m) => m.supportsUsbCPd);
    }
    if (q) {
      items = items.filter((m) => {
        const gearText = sanitizeGearList(m.offeredGear)
          .map((g) => `${getGearLabel(g)} ${getGearShortLabel(g)}`)
          .join(' ');
        const haystack = [
          m.displayName,
          m.username,
          m.deviceModel || '',
          m.bio || '',
          m.approxAreaLabel || '',
          m.supportsReverseWireless ? 'wireless qi reverse' : '',
          m.supportsUsbCPd ? 'usb usb-c wired cable pd' : '',
          gearText,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
    }
    if (sortMode === 'closest') {
      items.sort((a, b) => (a.distanceMiles ?? 99) - (b.distanceMiles ?? 99));
    } else if (sortMode === 'trust') {
      items.sort((a, b) => b.trustScore - a.trustScore || b.completedSessions - a.completedSessions);
    } else {
      items.sort(
        (a, b) =>
          (b.currentBatteryPct - b.shareUntilPct) -
          (a.currentBatteryPct - a.shareUntilPct),
      );
    }
    return items;
  }, [members, favoritesOnly, favoriteIds, hideSamples, availableOnly, methodFilter, searchQuery, sortMode]);

  const handleSelect = (member: MemberProfile) => {
    setSelectedId(member.uid);
    onSelectMember(member);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header & filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0E1511] dark:text-[#ECF1ED]">
            {t.nearbyHelpers}
          </h1>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] mt-0.5">
            {filtered.length} registered or preview {filtered.length === 1 ? 'member' : 'members'} sharing approximate areas
          </p>
        </div>

        {/* Mobile List/Map toggle */}
        <div className="lg:hidden grid grid-cols-2 p-1 rounded-xl bg-[#E8EEE9] dark:bg-[#151C18] w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setMobileView('map')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileView === 'map'
                ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C]'
                : 'text-[#526458] dark:text-[#93A498]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {t.mapTab}
          </button>
          <button
            type="button"
            onClick={() => setMobileView('list')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileView === 'list'
                ? 'bg-white dark:bg-[#22C55E] text-[#0E1511] dark:text-[#051B0C]'
                : 'text-[#526458] dark:text-[#93A498]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            {t.listTab}
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#6B7D71] dark:text-[#7E9084] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label="Search nearby helpers"
          className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white dark:bg-[#111713] border border-[#D4DDD6] dark:border-[#222C25] text-sm text-[#0E1511] dark:text-[#ECF1ED] placeholder:text-[#7C8E82] focus:outline-none focus:border-[#22C55E]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7D71] dark:text-[#8E9F93] hover:bg-[#EDF2EE] dark:hover:bg-[#1B241E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAvailableOnly((v) => !v)}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            availableOnly
              ? 'bg-[#22C55E] border-[#22C55E] text-[#051B0C] font-semibold'
              : 'bg-white dark:bg-[#111713] border-[#D4DDD6] dark:border-[#222C25] text-[#4C5E52] dark:text-[#9AA99E]'
          }`}
        >
          {t.availableOnly}
        </button>

        {onToggleFavorite && (
          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              favoritesOnly
                ? 'bg-amber-400 border-amber-400 text-[#1F1302] font-semibold'
                : 'bg-white dark:bg-[#111713] border-[#D4DDD6] dark:border-[#222C25] text-[#4C5E52] dark:text-[#9AA99E]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-[#1F1302]' : ''}`} />
            {t.favoritesOnly}
            {favoriteIds.length > 0 ? ` (${favoriteIds.length})` : ''}
          </button>
        )}

        <button
          type="button"
          aria-pressed={hideSamples}
          onClick={() => setHideSamples((v) => !v)}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            hideSamples
              ? 'bg-[#22C55E] border-[#22C55E] text-[#051B0C] font-semibold'
              : 'bg-white dark:bg-[#111713] border-[#D4DDD6] dark:border-[#222C25] text-[#4C5E52] dark:text-[#9AA99E]'
          }`}
        >
          {hideSamples ? t.realMembersOnly : t.hidePreviewHosts}
        </button>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E8EEE9] dark:bg-[#141B17]">
          {(['all', 'gear', 'wireless', 'wired'] as MethodFilter[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                methodFilter === m
                  ? 'bg-white dark:bg-[#223027] text-[#0E1511] dark:text-[#ECF1ED]'
                  : 'text-[#5A6B60] dark:text-[#8E9F93]'
              }`}
            >
              {m === 'all' ? t.allOptions : m === 'gear' ? 'Gear / Bank' : m === 'wireless' ? 'Wireless' : 'USB-C'}
            </button>
          ))}
        </div>

        <select
          aria-label="Sort nearby helpers"
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as SortMode)}
          className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#111713] border border-[#D4DDD6] dark:border-[#222C25] text-xs font-medium text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
        >
          <option value="closest">{t.closestFirst}</option>
          <option value="trust">{t.highestTrust}</option>
          <option value="battery">{t.mostSpareCharge}</option>
        </select>
      </div>

      {locationNotice && (
        <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">{locationNotice}</p>
      )}

      {/* Split desktop layout: Interactive Google Map + Member List */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div
          className={`lg:col-span-7 h-[420px] lg:h-[560px] ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <NearbyMap
            center={center}
            members={filtered}
            selectedId={selectedId}
            onSelectMember={handleSelect}
            onRequestLocation={onRequestLocation}
            locating={locating}
            isDark={isDark}
            quotaExceeded={quotaExceeded}
          />
        </div>

        <div
          className={`lg:col-span-5 space-y-2.5 lg:max-h-[560px] lg:overflow-y-auto pr-0.5 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          {filtered.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                No matching helpers right now
              </p>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
                {hideSamples
                  ? 'No other real members are available nearby right now. You can turn preview hosts back on to explore how LendAVolt works.'
                  : 'Try clearing your search or switching the charging option filter to "All options".'}
              </p>
              {(hideSamples || searchQuery) && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {hideSamples && (
                    <button
                      type="button"
                      onClick={() => setHideSamples(false)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#22C55E] text-[#051B0C] text-xs font-semibold cursor-pointer"
                    >
                      Show preview hosts
                    </button>
                  )}
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[38px] px-3.5 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-xs font-medium text-[#0E1511] dark:text-[#ECF1ED] cursor-pointer"
                    >
                      Clear search
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            filtered.map((member) => {
              const spare = Math.max(0, member.currentBatteryPct - member.shareUntilPct);
              const isSelected = selectedId === member.uid;
              const isFav = favoriteIds.includes(member.uid);
              return (
                <div
                  key={member.uid}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelect(member)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelect(member);
                    }
                  }}
                  className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer flex items-center gap-3.5 ${
                    isSelected
                      ? 'bg-[#EAF6EE] dark:bg-[#132218] border-[#22C55E]'
                      : 'bg-white dark:bg-[#0F1411] border-[#DCE3DD] dark:border-[#1E2721] hover:border-[#22C55E]/50'
                  }`}
                >
                  <AvatarImage src={member.photoUrl} name={member.displayName} sizeClass="w-12 h-12" />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED] inline-flex items-center gap-1 truncate">
                        {member.displayName}
                        {member.isEmailVerified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                        )}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-mono font-semibold tabular-nums text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1">
                          <Battery className="w-3.5 h-3.5" />
                          {member.showBatteryPct ? `${spare}% spare` : 'Ask'}
                        </span>
                        {onToggleFavorite && (
                          <button
                            type="button"
                            aria-label={isFav ? `Remove ${member.displayName} from favorites` : `Save ${member.displayName} to favorites`}
                            aria-pressed={isFav}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(member.uid);
                            }}
                            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[#EDF2EE] dark:hover:bg-[#1B251F] cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                isFav
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[#809286]'
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-[#5A6B60] dark:text-[#8E9F93] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="inline-flex items-center gap-0.5 tabular-nums text-[#0E1511] dark:text-[#DCE6DF]">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {member.reviewCount > 0 ? member.trustScore.toFixed(1) : 'New'}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">{member.distanceLabel || 'Nearby'}</span>
                      {member.showDeviceInfo && member.deviceModel && (
                        <>
                          <span>·</span>
                          <span className="truncate">{member.deviceModel}</span>
                        </>
                      )}
                    </div>

                    <div className="text-[11px] text-[#64756A] dark:text-[#7E9084] flex flex-wrap items-center gap-x-3 gap-y-1">
                      {member.supportsReverseWireless && (
                        <span className="inline-flex items-center gap-1">
                          <Wifi className="w-3 h-3 text-[#22C55E]" />
                          Wireless
                        </span>
                      )}
                      {member.supportsUsbCPd && (
                        <span className="inline-flex items-center gap-1">
                          <Cable className="w-3 h-3 text-[#22C55E]" />
                          USB-C PD
                        </span>
                      )}
                      {sanitizeGearList(member.offeredGear).length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#4ADE80]">
                          <Plug className="w-3 h-3" />
                          {sanitizeGearList(member.offeredGear)
                            .slice(0, 2)
                            .map(getGearShortLabel)
                            .join(', ')}
                        </span>
                      )}
                      {member.isSampleHost && <span>Sample host</span>}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
