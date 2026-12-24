import type { MemberProfile, PowerSession, PowerSpeed, ShareMethod, TrustFeedback } from '../types/models';

export interface HelperBadge {
  id: string;
  label: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface HelperImpactStats {
  totalMahShared: number;
  sessionsShared: number;
  sessionsReceived: number;
  fiveStarReviews: number;
  badges: HelperBadge[];
  unlockedCount: number;
}

const DEFAULT_RECEIVER_CAPACITY_MAH = 4500;

/**
 * Estimates total mAh shared across completed sessions where the user provided power.
 * Uses battery percentage transferred × the user's configured or standard phone capacity.
 */
export function computeHelperStats(
  sessions: PowerSession[],
  profile: MemberProfile,
  reviewsReceived: TrustFeedback[],
): HelperImpactStats {
  const uid = profile.uid;
  const capacity = profile.batteryCapacityMah && profile.batteryCapacityMah >= 1000
    ? Math.min(profile.batteryCapacityMah, 6000)
    : DEFAULT_RECEIVER_CAPACITY_MAH;

  let totalMahShared = 0;
  let sessionsShared = 0;
  let sessionsReceived = 0;

  for (const sess of sessions) {
    if (sess.status === 'active') continue;
    const gainedPct = Math.max(0, sess.currentRequesterPct - sess.startRequesterPct);
    const givenPct = Math.max(0, sess.startProviderPct - sess.currentProviderPct);
    const transferredPct = Math.max(gainedPct, givenPct);

    if (sess.providerId === uid) {
      sessionsShared += 1;
      totalMahShared += Math.round((transferredPct / 100) * capacity);
    } else if (sess.requesterId === uid) {
      sessionsReceived += 1;
    }
  }

  const totalCompleted = Math.max(profile.completedSessions, sessionsShared + sessionsReceived);
  const fiveStarReviews = reviewsReceived.filter((r) => r.rating >= 5).length;
  const cleanSafetyRecord = profile.reportedIssues === 0 && totalCompleted >= 1;

  const badges: HelperBadge[] = [
    {
      id: 'first_charge',
      label: 'First Spark',
      description: 'Complete your first battery-sharing session.',
      unlocked: totalCompleted >= 1,
      progressLabel: `${Math.min(1, totalCompleted)}/1`,
    },
    {
      id: 'power_ally',
      label: 'Power Ally',
      description: 'Share at least 1,000 mAh with people nearby.',
      unlocked: totalMahShared >= 1000,
      progressLabel: `${Math.min(1000, totalMahShared).toLocaleString()}/1,000 mAh`,
    },
    {
      id: 'community_hero',
      label: 'Battery Hero',
      description: 'Share at least 5,000 mAh across LendAVolt.',
      unlocked: totalMahShared >= 5000,
      progressLabel: `${Math.min(5000, totalMahShared).toLocaleString()}/5,000 mAh`,
    },
    {
      id: 'five_star',
      label: 'Top Rated',
      description: 'Earn a 5-star review from a community member.',
      unlocked: fiveStarReviews >= 1,
      progressLabel: `${Math.min(1, fiveStarReviews)}/1`,
    },
    {
      id: 'safe_sharer',
      label: 'Safe Sharer',
      description: 'Complete sessions with zero safety issues reported.',
      unlocked: cleanSafetyRecord,
      progressLabel: cleanSafetyRecord ? 'Verified' : '0 issues needed',
    },
    {
      id: 'ready_gear',
      label: 'Gear Carrier',
      description: 'List spare cables or a power bank you can lend.',
      unlocked: Boolean(profile.offeredGear && profile.offeredGear.length > 0),
      progressLabel: profile.offeredGear?.length ? `${profile.offeredGear.length} item(s)` : '0 items',
    },
  ];

  return {
    totalMahShared,
    sessionsShared,
    sessionsReceived,
    fiveStarReviews,
    badges,
    unlockedCount: badges.filter((b) => b.unlocked).length,
  };
}

/**
 * Estimates charging duration in minutes and a readable target clock time.
 * Rates reflect realistic phone-to-phone sharing speeds (not wall chargers).
 */
export function estimateChargeEta(
  deltaPct: number,
  method: ShareMethod,
  speed: PowerSpeed = 'standard',
): { minutes: number; etaLabel: string; rateLabel: string } {
  const safeDelta = Math.max(1, Math.min(95, Math.round(deltaPct)));
  let pctPerMinute = 1.0;

  if (method === 'wireless') {
    pctPerMinute = speed === 'fast' ? 0.55 : speed === 'eco' ? 0.3 : 0.4;
  } else {
    pctPerMinute = speed === 'fast' ? 1.6 : speed === 'eco' ? 0.75 : 1.1;
  }

  const minutes = Math.max(3, Math.round(safeDelta / pctPerMinute));
  const readyAt = new Date(Date.now() + minutes * 60 * 1000);
  const etaTime = readyAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return {
    minutes,
    etaLabel: `~${minutes} min · est. ${etaTime}`,
    rateLabel: `~${pctPerMinute.toFixed(1)}%/min`,
  };
}
