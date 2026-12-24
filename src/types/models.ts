export type PlatformType = 'android' | 'ios';
export type ShareMethod = 'wireless' | 'wired';
export type GearOption =
  | 'power_bank'
  | 'usb_c'
  | 'micro_usb'
  | 'lightning'
  | 'wall_adapter'
  | 'qi_pad';
export type PowerSpeed = 'standard' | 'fast' | 'eco';
export type RequestState = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'in_session' | 'completed';
export type SessionState = 'active' | 'completed' | 'stopped_threshold' | 'reported';
export type AppSection = 'home' | 'nearby' | 'requests' | 'activity' | 'profile';

export interface MemberProfile {
  uid: string;
  displayName: string;
  username: string;
  photoUrl?: string;
  bio?: string;
  deviceModel?: string;
  osPlatform: PlatformType;
  supportsReverseWireless: boolean;
  supportsUsbCPd: boolean;
  offeredGear?: GearOption[];
  availableForSharing: boolean;
  currentBatteryPct: number;
  shareUntilPct: number;
  minPreservePct: number;
  preferredSpeed: PowerSpeed;
  batteryCapacityMah?: number;
  maxShareMah?: number;
  approxLat?: number;
  approxLng?: number;
  approxAreaLabel?: string;
  trustScore: number;
  reviewCount: number;
  completedSessions: number;
  cancelledSessions: number;
  reportedIssues: number;
  isEmailVerified: boolean;
  showDeviceInfo: boolean;
  showBatteryPct: boolean;
  isSampleHost?: boolean;
  distanceLabel?: string;
  distanceMiles?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PrivateAccountSettings {
  ownerId: string;
  email?: string;
  tosAccepted: boolean;
  locationSharingEnabled: boolean;
  blockedUserIds?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BugReportCategory = 'bug' | 'crash' | 'safety' | 'feature' | 'account';

export interface BugReport {
  id: string;
  reporterId: string;
  category: BugReportCategory;
  description: string;
  deviceInfo?: string;
  status: 'open';
  createdAt?: unknown;
}

export interface PowerRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterPhoto?: string;
  requesterDevice: string;
  requesterBatteryPct: number;
  providerId: string;
  providerName: string;
  providerPhoto?: string;
  providerDevice: string;
  providerBatteryPct: number;
  method: ShareMethod;
  requestedMinutes: number;
  targetPct: number;
  meetupNote: string;
  status: RequestState;
  isSampleHost: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PowerSession {
  id: string;
  requestId: string;
  requesterId: string;
  requesterName: string;
  providerId: string;
  providerName: string;
  method: ShareMethod;
  targetSpeed: PowerSpeed;
  startProviderPct: number;
  currentProviderPct: number;
  minPreservePct: number;
  startRequesterPct: number;
  currentRequesterPct: number;
  meetupSpot: string;
  status: SessionState;
  issueReport?: string;
  isSampleHost: boolean;
  startedAt?: unknown;
  endedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatNote {
  id: string;
  sessionId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt?: unknown;
}

export interface TrustFeedback {
  id: string;
  sessionId: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  rating: number;
  comment: string;
  isPublic: boolean;
  createdAt?: unknown;
}
