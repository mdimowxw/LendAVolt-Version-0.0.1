import { useMemo, useState } from 'react';
import {
  Battery,
  Cable,
  CheckCircle2,
  List,
  MapPin,
  Plug,
  Star,
  Wifi,
} from 'lucide-react';
import { AvatarImage } from './AvatarImage';
import { NearbyMap } from './NearbyMap';
import { getGearShortLabel, sanitizeGearList } from '../lib/gear';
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
  onRequestLocation,
  onSelectMember,
}: NearbyViewProps) {
  const [availableOnly, setAvailableOnly] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>('closest');
  const [methodFilter, setMethodFilter] = useState<MethodFilter>('all');
  const [mobileView, setMobileView] = useState<'list' | 'map'>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let items = [...members];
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
  }, [members, availableOnly, methodFilter, sortMode]);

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
            Nearby helpers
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
            Map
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
            List
          </button>
        </div>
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
          Available only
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
              {m === 'all' ? 'All options' : m === 'gear' ? 'Gear / Bank' : m === 'wireless' ? 'Wireless' : 'USB-C'}
            </button>
          ))}
        </div>

        <select
          aria-label="Sort nearby helpers"
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as SortMode)}
          className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#111713] border border-[#D4DDD6] dark:border-[#222C25] text-xs font-medium text-[#0E1511] dark:text-[#ECF1ED] focus:outline-none focus:border-[#22C55E]"
        >
          <option value="closest">Closest first</option>
          <option value="trust">Highest trust</option>
          <option value="battery">Most spare charge</option>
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
            <div className="rounded-3xl bg-white dark:bg-[#0F1411] border border-[#DCE3DD] dark:border-[#1E2721] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                No matching helpers right now
              </p>
              <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93]">
                Try switching the charging option filter to &ldquo;All options&rdquo;.
              </p>
            </div>
          ) : (
            filtered.map((member) => {
              const spare = Math.max(0, member.currentBatteryPct - member.shareUntilPct);
              const isSelected = selectedId === member.uid;
              return (
                <button
                  key={member.uid}
                  type="button"
                  onClick={() => handleSelect(member)}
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
                      <span className="text-xs font-mono font-semibold tabular-nums text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1 shrink-0">
                        <Battery className="w-3.5 h-3.5" />
                        {member.showBatteryPct ? `${spare}% spare` : 'Ask'}
                      </span>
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
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
