import { useState } from 'react';
import { Map as GoogleMap, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps';
import { Battery, Navigation, Star } from 'lucide-react';
import type { MemberProfile } from '../types/models';
import { AvatarImage } from './AvatarImage';

interface NearbyMapProps {
  center: { lat: number; lng: number };
  members: MemberProfile[];
  selectedId: string | null;
  onSelectMember: (member: MemberProfile) => void;
  onRequestLocation: () => void;
  locating: boolean;
  isDark: boolean;
  quotaExceeded: boolean;
}

export function NearbyMap({
  center,
  members,
  selectedId,
  onSelectMember,
  onRequestLocation,
  locating,
  isDark,
  quotaExceeded,
}: NearbyMapProps) {
  const [infoMember, setInfoMember] = useState<MemberProfile | null>(null);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey || quotaExceeded) {
    return (
      <div className="relative w-full h-full min-h-[340px] rounded-2xl bg-[#E7EDE8] dark:bg-[#0C110E] border border-[#D4DDD6] dark:border-[#1E2721] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="w-11 h-11 rounded-2xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
          <Navigation className="w-5 h-5" />
        </div>
        <div className="max-w-xs space-y-1">
          <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
            {quotaExceeded ? 'Map temporarily unavailable' : 'Interactive map loading'}
          </p>
          <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed">
            {quotaExceeded
              ? 'Google Maps Platform reached its daily quota. You can still browse and message all nearby members in the list.'
              : 'Configure VITE_GOOGLE_MAPS_API_KEY to display live approximate meetup pins.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[340px] rounded-2xl overflow-hidden border border-[#D4DDD6] dark:border-[#1E2721] bg-[#0B100D]">
      <GoogleMap
        defaultCenter={center}
        defaultZoom={15}
        mapId="DEMO_MAP_ID"
        colorScheme={isDark ? 'DARK' : 'LIGHT'}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl
        className="w-full h-full"
      >
        {/* Current user approximate pin */}
        <AdvancedMarker position={center} title="Your approximate area">
          <div className="relative flex items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-[#22C55E]/20 border border-[#22C55E]/40" />
            <div className="absolute w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-white dark:border-[#070A08]" />
          </div>
        </AdvancedMarker>

        {/* Nearby registered and sample members */}
        {members.map((member) => {
          if (member.approxLat === undefined || member.approxLng === undefined) return null;
          const isSelected = selectedId === member.uid;
          const batteryText = member.showBatteryPct ? `${member.currentBatteryPct}%` : 'Ready';
          return (
            <AdvancedMarker
              key={member.uid}
              position={{ lat: member.approxLat, lng: member.approxLng }}
              title={`${member.displayName} (${batteryText})`}
              zIndex={isSelected ? 40 : 10}
              onClick={() => {
                setInfoMember(member);
                onSelectMember(member);
              }}
            >
              <button
                type="button"
                className={`flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border shadow-md transition-transform cursor-pointer ${
                  isSelected
                    ? 'bg-[#22C55E] text-[#051B0C] border-[#15803D] scale-105'
                    : 'bg-[#0F1411] text-[#ECF1ED] border-[#2C3A30] hover:scale-105'
                }`}
              >
                <AvatarImage
                  src={member.photoUrl}
                  name={member.displayName}
                  sizeClass="w-6 h-6"
                  textClass="text-[10px]"
                  roundedClass="rounded-full"
                />
                <span className="text-[11px] font-semibold font-mono tabular-nums whitespace-nowrap">
                  {batteryText}
                </span>
              </button>
            </AdvancedMarker>
          );
        })}

        {infoMember &&
          infoMember.approxLat !== undefined &&
          infoMember.approxLng !== undefined && (
            <InfoWindow
              position={{ lat: infoMember.approxLat, lng: infoMember.approxLng }}
              pixelOffset={[0, -34]}
              onCloseClick={() => setInfoMember(null)}
            >
              <div className="min-w-[180px] p-1 text-[#0E1511] space-y-1.5">
                <div className="flex items-center gap-2">
                  <AvatarImage
                    src={infoMember.photoUrl}
                    name={infoMember.displayName}
                    sizeClass="w-8 h-8"
                    textClass="text-xs"
                    roundedClass="rounded-lg"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{infoMember.displayName}</p>
                    <p className="text-[11px] text-[#56685C] flex items-center gap-1 tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {infoMember.reviewCount > 0 ? infoMember.trustScore.toFixed(1) : 'New'}
                      <span>·</span>
                      <span>{infoMember.distanceLabel || 'Nearby'}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#3F4F44]">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Battery className="w-3.5 h-3.5 text-[#16A34A]" />
                    {infoMember.showBatteryPct ? `${infoMember.currentBatteryPct}%` : 'Shared on request'}
                  </span>
                  <span>
                    {infoMember.supportsReverseWireless ? 'Wireless · USB-C' : 'USB-C only'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectMember(infoMember)}
                  className="w-full py-1.5 rounded-lg bg-[#0E1511] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#1E2B23]"
                >
                  View profile &amp; request
                </button>
              </div>
            </InfoWindow>
          )}
      </GoogleMap>

      {/* Compact floating recenter button */}
      <button
        type="button"
        onClick={onRequestLocation}
        disabled={locating}
        className="absolute bottom-4 left-4 min-h-[40px] px-3.5 rounded-xl bg-white/95 dark:bg-[#101613]/95 border border-[#D4DDD6] dark:border-[#243028] text-xs font-medium text-[#0E1511] dark:text-[#ECF1ED] shadow-md flex items-center gap-1.5 hover:bg-white dark:hover:bg-[#17201B] transition-colors cursor-pointer disabled:opacity-60"
      >
        <Navigation className={`w-3.5 h-3.5 text-[#22C55E] ${locating ? 'animate-pulse' : ''}`} />
        {locating ? 'Locating...' : 'Use approximate GPS'}
      </button>

      {/* Privacy reminder */}
      <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-[#070A08]/80 text-[#ECF1ED] text-[11px] backdrop-blur-sm">
        Approximate areas only · exact addresses stay hidden
      </div>
    </div>
  );
}
