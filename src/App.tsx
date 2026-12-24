import { useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Clock,
  Home,
  MapPin,
  User as UserIcon,
  WifiOff,
} from 'lucide-react';
import { ActivityView } from './components/ActivityView';
import { BrandLogo } from './components/BrandLogo';
import { HomeView } from './components/HomeView';
import { MemberDetailSheet } from './components/MemberDetailSheet';
import { NearbyView } from './components/NearbyView';
import { OnboardingAuth } from './components/OnboardingAuth';
import { ProfileView } from './components/ProfileView';
import { RequestsView } from './components/RequestsView';
import { SessionPanel } from './components/SessionPanel';
import { WelcomeTourModal } from './components/WelcomeTourModal';
import { buildSampleHosts } from './data/communityHosts';
import {
  getOverheatLevel,
  loadSoundAlertsEnabled,
  playAlertTone,
  saveSoundAlertsEnabled,
} from './lib/alerts';
import { useI18n } from './lib/I18nContext';
import {
  formatDistanceLabel,
  hasSeenWelcomeTour,
  loadDistanceUnit,
  loadFavoriteHelperIds,
  markWelcomeTourSeen,
  saveDistanceUnit,
  saveFavoriteHelperIds,
  type DistanceUnit,
} from './lib/prefs';
import {
  computeDistanceMiles,
  detectDeviceDefaults,
  jitterCoordinate,
  readDeviceBattery,
  subscribeDeviceBattery,
} from './lib/deviceBattery';
import {
  getNativeHardwareBattery,
  getNativeUsbSafety,
  subscribeNativeHardwareBattery,
  subscribeNativeUsbSafety,
  type HardwareBatteryInfo,
  type UsbSafetyStatus,
} from './lib/nativeBattery';
import { signOutNativeGoogleIfPresent } from './lib/nativeGoogleAuth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { loadThemePrefs, saveThemePrefs, type AccentScheme } from './lib/theme';
import {
  clampNumber,
  sanitizePhotoUrl,
  sanitizeText,
  sanitizeUsername,
  VALIDATION_LIMITS,
} from './lib/validation';
import type {
  AppSection,
  BugReportCategory,
  MemberProfile,
  PowerRequest,
  PowerSession,
  PrivateAccountSettings,
  ShareMethod,
  TrustFeedback,
} from './types/models';

const DEFAULT_CENTER = { lat: 51.5074, lng: -0.1278 };

const NAV_ITEMS: { id: AppSection; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'nearby', label: 'Nearby', icon: MapPin },
  { id: 'requests', label: 'Requests', icon: Bell },
  { id: 'activity', label: 'Activity', icon: Clock },
  { id: 'profile', label: 'Account', icon: UserIcon },
];

export default function App() {
  const { t } = useI18n();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [verificationTick, setVerificationTick] = useState(0);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [privateSettings, setPrivateSettings] = useState<PrivateAccountSettings | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [registeredMembers, setRegisteredMembers] = useState<MemberProfile[]>([]);
  const [requestsOut, setRequestsOut] = useState<PowerRequest[]>([]);
  const [requestsIn, setRequestsIn] = useState<PowerRequest[]>([]);
  const [sessionsOut, setSessionsOut] = useState<PowerSession[]>([]);
  const [sessionsIn, setSessionsIn] = useState<PowerSession[]>([]);
  const [reviews, setReviews] = useState<TrustFeedback[]>([]);

  const [section, setSection] = useState<AppSection>('home');
  const [selectedMember, setSelectedMember] = useState<MemberProfile | null>(null);
  const [openSessionId, setOpenSessionId] = useState<string | null>(null);

  const [center, setCenter] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');

  const [batterySupported, setBatterySupported] = useState(false);
  const [isChargingDevice, setIsChargingDevice] = useState(false);
  const [dischargingMinutes, setDischargingMinutes] = useState<number | null>(null);
  const [hardwareInfo, setHardwareInfo] = useState<HardwareBatteryInfo | null>(null);
  const [usbSafety, setUsbSafety] = useState<UsbSafetyStatus | null>(null);

  const initialTheme = useMemo(() => loadThemePrefs(), []);
  const [isDark, setIsDark] = useState(initialTheme.isDark);
  const [accentScheme, setAccentScheme] = useState<AccentScheme>(initialTheme.accentScheme);
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState(() => loadSoundAlertsEnabled());
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(() => loadDistanceUnit());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteHelperIds());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);
  const [sosResetSignal, setSosResetSignal] = useState(0);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [toast, setToast] = useState('');
  const [accountDeletedNotice, setAccountDeletedNotice] = useState('');

  const tosAcceptedRef = useRef(true);
  const lastSyncedBatteryRef = useRef<number | null>(null);
  const batterySyncTimerRef = useRef<number | null>(null);
  const prevPendingUidRef = useRef<string | null>(null);
  const prevPendingCountRef = useRef<number>(0);
  const lastOverheatLevelRef = useRef<'none' | 'warm' | 'critical'>('none');
  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

  // Sync Tailwind v4 class-based dark theme and accent scheme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.accent = accentScheme;
    saveThemePrefs(isDark, accentScheme);
  }, [isDark, accentScheme]);

  // Listen for Google Maps Platform quota/auth events (Case A Demo Key defense)
  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Track online/offline connectivity status
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Persist distance unit preference locally
  useEffect(() => {
    saveDistanceUnit(distanceUnit);
  }, [distanceUnit]);

  // Persist favorite trusted helper IDs locally on this device
  useEffect(() => {
    saveFavoriteHelperIds(favoriteIds);
  }, [favoriteIds]);

  const navLabels: Record<AppSection, string> = {
    home: t.navHome,
    nearby: t.navNearby,
    requests: t.navRequests,
    activity: t.navActivity,
    profile: t.navAccount,
  };

  // Show the 3-step welcome tour once for first-time signed-in users
  useEffect(() => {
    if (profile && !hasSeenWelcomeTour()) {
      setShowWelcomeTour(true);
    }
  }, [profile]);

  // Auto-dismiss brief toast notices
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setProfile(null);
        setPrivateSettings(null);
        setRegisteredMembers([]);
        setRequestsOut([]);
        setRequestsIn([]);
        setSessionsOut([]);
        setSessionsIn([]);
        setReviews([]);
        setSelectedMember(null);
        setOpenSessionId(null);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? '';
  const isVerified = Boolean(user?.emailVerified) || verificationTick > 0;
  const [tokenReadyForUid, setTokenReadyForUid] = useState<string | null>(null);
  const [profileError, setProfileError] = useState('');

  // Bootstrap or fetch owner profile + private settings once verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setTokenReadyForUid(null);
      return;
    }
    let active = true;

    const loadOrCreateProfile = async () => {
      setProfileLoading(true);
      setProfileError('');
      try {
        // Ensure Firestore receives a fresh JWT containing email_verified: true
        const tokenResult = await user.getIdTokenResult(false);
        if (!tokenResult.claims.email_verified) {
          await user.getIdToken(true);
        }
        if (active) {
          setTokenReadyForUid(user.uid);
        }

        const [battery, nativeHw, nativeUsb] = await Promise.all([
          readDeviceBattery(),
          getNativeHardwareBattery(),
          getNativeUsbSafety(),
        ]);
        if (active) {
          if (nativeUsb) {
            setUsbSafety(nativeUsb);
          }
          if (nativeHw) {
            setHardwareInfo(nativeHw);
            setBatterySupported(true);
            setIsChargingDevice(nativeHw.isCharging);
          } else {
            setBatterySupported(battery.supported);
            setIsChargingDevice(battery.isCharging);
            setDischargingMinutes(battery.dischargingMinutes);
          }
        }

        const userRef = doc(db, 'users', user.uid);
        const privRef = doc(db, 'users_private', user.uid);

        let userSnap;
        let privSnap;
        try {
          [userSnap, privSnap] = await Promise.all([
            getDoc(userRef),
            getDoc(privRef),
          ]);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }

        if (!userSnap.exists()) {
          const device = detectDeviceDefaults();
          const rawName = user.displayName || user.email?.split('@')[0] || 'LendAVolt User';
          const initialUsername = sanitizeUsername(
            (user.email?.split('@')[0] || rawName).replace(/\s+/g, '.'),
          );
          const hardwareModel =
            nativeHw && (nativeHw.manufacturer || nativeHw.model)
              ? `${nativeHw.manufacturer || ''} ${nativeHw.model || ''}`.trim()
              : device.deviceModel;
          const initialBatteryPct =
            nativeHw && nativeHw.levelPct >= 0 ? nativeHw.levelPct : battery.levelPct;
          const initialCapacityMah =
            nativeHw?.designCapacityMah && nativeHw.designCapacityMah >= VALIDATION_LIMITS.batteryCapacityMin
              ? nativeHw.designCapacityMah
              : device.batteryCapacityMah;
          const newProfile: Record<string, unknown> = {
            uid: user.uid,
            displayName: sanitizeText(rawName, VALIDATION_LIMITS.displayNameMax),
            username: initialUsername,
            photoUrl: sanitizePhotoUrl(user.photoURL || ''),
            bio: 'Happy to share spare charge in safe public places.',
            deviceModel: sanitizeText(hardwareModel, VALIDATION_LIMITS.deviceModelMax),
            osPlatform: device.osPlatform,
            supportsReverseWireless: device.supportsReverseWireless,
            supportsUsbCPd: device.supportsUsbCPd,
            offeredGear: [],
            availableForSharing: true,
            currentBatteryPct: clampNumber(initialBatteryPct, 5, 100),
            shareUntilPct: 50,
            minPreservePct: 40,
            preferredSpeed: 'standard',
            batteryCapacityMah: clampNumber(
              initialCapacityMah,
              VALIDATION_LIMITS.batteryCapacityMin,
              VALIDATION_LIMITS.batteryCapacityMax,
            ),
            approxLat: jitterCoordinate(DEFAULT_CENTER.lat, 0.0004),
            approxLng: jitterCoordinate(DEFAULT_CENTER.lng, 0.0004),
            approxAreaLabel: 'City center (approx.)',
            trustScore: 0,
            reviewCount: 0,
            completedSessions: 0,
            cancelledSessions: 0,
            reportedIssues: 0,
            isEmailVerified: Boolean(user.emailVerified),
            showDeviceInfo: true,
            showBatteryPct: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(userRef, newProfile);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
          }
        }

        if (!privSnap.exists()) {
          try {
            await setDoc(privRef, {
              ownerId: user.uid,
              email: sanitizeText(user.email || '', VALIDATION_LIMITS.emailMax),
              tosAccepted: tosAcceptedRef.current,
              locationSharingEnabled: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users_private/${user.uid}`);
          }
        }

        const [freshUser, freshPriv] = await Promise.all([
          getDoc(userRef),
          getDoc(privRef),
        ]);
        if (active && freshUser.exists()) {
          const data = freshUser.data() as MemberProfile;
          lastSyncedBatteryRef.current = data.currentBatteryPct;
          setProfile(data);
          if (data.approxLat !== undefined && data.approxLng !== undefined) {
            setCenter({ lat: data.approxLat, lng: data.approxLng });
          }
        }
        if (active && freshPriv.exists()) {
          setPrivateSettings(freshPriv.data() as PrivateAccountSettings);
        }
      } catch (err) {
        if (active) {
          setProfileError(
            err instanceof Error
              ? err.message
              : 'Could not load your profile. Please sign out and sign back in.',
          );
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    void loadOrCreateProfile();
    return () => {
      active = false;
    };
  }, [authReady, uid, isVerified, verificationTick, user]);

  // Live device battery listener (prefers native Android HardwareBattery plugin, falls back to WebView Battery API)
  useEffect(() => {
    if (!uid || !tokenReadyForUid || tokenReadyForUid !== uid) return;

    const syncPct = (nextPct: number) => {
      const clampedPct = clampNumber(nextPct, 0, 100);
      setProfile((prev) =>
        prev && prev.currentBatteryPct !== clampedPct
          ? { ...prev, currentBatteryPct: clampedPct }
          : prev,
      );

      if (
        lastSyncedBatteryRef.current === null ||
        Math.abs(clampedPct - lastSyncedBatteryRef.current) < 1
      ) {
        return;
      }

      if (batterySyncTimerRef.current !== null) {
        window.clearTimeout(batterySyncTimerRef.current);
      }
      batterySyncTimerRef.current = window.setTimeout(() => {
        lastSyncedBatteryRef.current = clampedPct;
        void updateDoc(doc(db, 'users', uid), {
          currentBatteryPct: clampedPct,
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Silently ignore transient offline sync failures
        });
      }, 2500);
    };

    const unsubNative = subscribeNativeHardwareBattery((info) => {
      setHardwareInfo(info);
      setBatterySupported(true);
      setIsChargingDevice(info.isCharging);
      if (info.levelPct >= 0) {
        syncPct(info.levelPct);
      }
    });

    const unsubUsb = subscribeNativeUsbSafety((status) => {
      setUsbSafety(status);
    });

    const unsubBattery = subscribeDeviceBattery((reading) => {
      if (!reading.supported) return;
      setBatterySupported(true);
      setIsChargingDevice(reading.isCharging);
      setDischargingMinutes(reading.dischargingMinutes);
      syncPct(reading.levelPct);
    });

    return () => {
      unsubNative();
      unsubUsb();
      unsubBattery();
      if (batterySyncTimerRef.current !== null) {
        window.clearTimeout(batterySyncTimerRef.current);
      }
    };
  }, [uid, tokenReadyForUid]);

  // Scoped Firestore listeners (all bounded with limit and gated on refreshed verified token)
  useEffect(() => {
    if (!authReady || !uid || !user?.emailVerified || tokenReadyForUid !== uid) return;

    const usersPath = 'users';
    const unsubUsers = onSnapshot(
      query(
        collection(db, usersPath),
        where('availableForSharing', '==', true),
        limit(30),
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as MemberProfile)
          .filter((m) => m.uid !== uid);
        setRegisteredMembers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, usersPath),
    );

    const reqPath = 'requests';
    const unsubReqOut = onSnapshot(
      query(collection(db, reqPath), where('requesterId', '==', uid), limit(30)),
      (snap) => {
        setRequestsOut(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PowerRequest, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, reqPath),
    );
    const unsubReqIn = onSnapshot(
      query(collection(db, reqPath), where('providerId', '==', uid), limit(30)),
      (snap) => {
        setRequestsIn(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PowerRequest, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, reqPath),
    );

    const sessPath = 'sessions';
    const unsubSessOut = onSnapshot(
      query(collection(db, sessPath), where('requesterId', '==', uid), limit(30)),
      (snap) => {
        setSessionsOut(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PowerSession, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, sessPath),
    );
    const unsubSessIn = onSnapshot(
      query(collection(db, sessPath), where('providerId', '==', uid), limit(30)),
      (snap) => {
        setSessionsIn(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PowerSession, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, sessPath),
    );

    const revPath = 'reviews';
    const unsubReviews = onSnapshot(
      query(collection(db, revPath), where('isPublic', '==', true), limit(50)),
      (snap) => {
        setReviews(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrustFeedback, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, revPath),
    );

    return () => {
      unsubUsers();
      unsubReqOut();
      unsubReqIn();
      unsubSessOut();
      unsubSessIn();
      unsubReviews();
    };
  }, [authReady, uid, user?.emailVerified, tokenReadyForUid]);

  const blockedUserIds = useMemo(
    () => privateSettings?.blockedUserIds || [],
    [privateSettings?.blockedUserIds],
  );

  // Combine registered members with clearly labeled sample hosts for day-one usability
  const allNearbyMembers = useMemo(() => {
    const samples = buildSampleHosts(center.lat, center.lng);
    const combined = [...registeredMembers, ...samples].filter(
      (member) => !blockedUserIds.includes(member.uid),
    );
    return combined.map((member) => {
      const memberReviews = reviews.filter((r) => r.revieweeId === member.uid);
      const computedTrust =
        memberReviews.length > 0 && !member.isSampleHost
          ? memberReviews.reduce((acc, r) => acc + r.rating, 0) / memberReviews.length
          : member.trustScore;
      const dist = computeDistanceMiles(
        center.lat,
        center.lng,
        member.approxLat,
        member.approxLng,
      );
      return {
        ...member,
        trustScore: computedTrust,
        reviewCount: member.isSampleHost
          ? member.reviewCount
          : Math.max(member.reviewCount, memberReviews.length),
        distanceMiles: dist,
        distanceLabel: formatDistanceLabel(dist, distanceUnit),
      };
    });
  }, [registeredMembers, center.lat, center.lng, reviews, blockedUserIds, distanceUnit]);

  const allRequests = useMemo(() => {
    const merged: Record<string, PowerRequest> = {};
    for (const r of [...requestsOut, ...requestsIn]) {
      if (r.status === 'pending' && r.providerId === uid && blockedUserIds.includes(r.requesterId)) {
        continue;
      }
      merged[r.id] = r;
    }
    return Object.values(merged).reverse();
  }, [requestsOut, requestsIn, uid, blockedUserIds]);

  const allSessions = useMemo(() => {
    const merged: Record<string, PowerSession> = {};
    for (const s of [...sessionsOut, ...sessionsIn]) {
      merged[s.id] = s;
    }
    return Object.values(merged).reverse();
  }, [sessionsOut, sessionsIn]);

  const activeSession = useMemo(
    () => allSessions.find((s) => s.status === 'active') || null,
    [allSessions],
  );

  const openSession = useMemo(
    () => allSessions.find((s) => s.id === openSessionId) || null,
    [allSessions, openSessionId],
  );

  const pendingIncomingCount = useMemo(
    () =>
      requestsIn.filter(
        (r) => r.status === 'pending' && !blockedUserIds.includes(r.requesterId),
      ).length,
    [requestsIn, blockedUserIds],
  );

  // Save local notification sound preference
  useEffect(() => {
    saveSoundAlertsEnabled(soundAlertsEnabled);
  }, [soundAlertsEnabled]);

  // Play a gentle chime when a new incoming charging request arrives (skip initial load)
  useEffect(() => {
    if (!uid) {
      prevPendingUidRef.current = null;
      prevPendingCountRef.current = 0;
      return;
    }
    if (prevPendingUidRef.current !== uid) {
      prevPendingUidRef.current = uid;
      prevPendingCountRef.current = pendingIncomingCount;
      return;
    }
    if (pendingIncomingCount > prevPendingCountRef.current) {
      playAlertTone('request');
      setToast('New charging request received!');
    }
    prevPendingCountRef.current = pendingIncomingCount;
  }, [uid, pendingIncomingCount]);

  // Play a single warning alert when battery temperature climbs into warm/critical range
  useEffect(() => {
    const level = getOverheatLevel(hardwareInfo?.temperatureC);
    const prev = lastOverheatLevelRef.current;
    if (level !== 'none' && level !== prev && !(prev === 'critical' && level === 'warm')) {
      playAlertTone('warning');
      setToast(
        level === 'critical'
          ? `Battery overheating (${hardwareInfo?.temperatureC?.toFixed(1)}°C) — pause charging!`
          : `Battery getting warm (${hardwareInfo?.temperatureC?.toFixed(1)}°C).`,
      );
    }
    lastOverheatLevelRef.current = level;
  }, [hardwareInfo?.temperatureC]);

  const handleTriggerSos = () => {
    setSection('nearby');
    setSosResetSignal((n) => n + 1);
    const closestAvailable = [...allNearbyMembers]
      .filter((m) => m.availableForSharing)
      .sort((a, b) => (a.distanceMiles ?? 99) - (b.distanceMiles ?? 99))[0];
    if (closestAvailable) {
      setSelectedMember(closestAvailable);
      setToast(`SOS: Opening closest helper (${closestAvailable.displayName}).`);
    } else {
      setToast('No available helpers right now. Try again shortly.');
    }
  };

  const reviewedSessionIds = useMemo(
    () => reviews.filter((r) => r.reviewerId === uid).map((r) => r.sessionId),
    [reviews, uid],
  );

  // --- Handlers ---
  const handleUpdateProfile = async (patch: Partial<MemberProfile>) => {
    if (!user || !profile) return;
    const prevProfile = profile;
    const merged: MemberProfile = { ...profile, ...patch };
    setProfile(merged);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setProfile(prevProfile);
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleUpdatePrivate = async (patch: Partial<PrivateAccountSettings>) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users_private', user.uid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setPrivateSettings((prev) => (prev ? { ...prev, ...patch } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users_private/${user.uid}`);
    }
  };

  const handleBlockUser = async (targetUid: string, displayName: string) => {
    if (!user || targetUid === user.uid) return;
    const cleanId = sanitizeText(targetUid, 128);
    if (!cleanId) return;
    const nextList = Array.from(new Set([...blockedUserIds, cleanId])).slice(0, 200);
    await handleUpdatePrivate({ blockedUserIds: nextList });
    setToast(`${displayName} has been blocked.`);
  };

  const handleUnblockUser = async (targetUid: string) => {
    if (!user) return;
    const nextList = blockedUserIds.filter((id) => id !== targetUid);
    await handleUpdatePrivate({ blockedUserIds: nextList });
    setToast('Member unblocked.');
  };

  const handleToggleFavorite = (targetUid: string) => {
    const exists = favoriteIds.includes(targetUid);
    setFavoriteIds((prev) =>
      prev.includes(targetUid) ? prev.filter((id) => id !== targetUid) : [...prev, targetUid],
    );
    setToast(exists ? 'Removed from favorites.' : 'Added to favorites.');
  };

  const handleSubmitBugReport = async (payload: {
    category: BugReportCategory;
    description: string;
    deviceInfo: string;
  }) => {
    if (!user) return;
    const cleanDesc = sanitizeText(payload.description, 1000);
    if (cleanDesc.length < 5) {
      throw new Error('Please write at least 5 characters.');
    }
    const reportPath = 'bug_reports';
    try {
      await addDoc(collection(db, reportPath), {
        reporterId: user.uid,
        category: payload.category,
        description: cleanDesc,
        deviceInfo: sanitizeText(payload.deviceInfo || '', 120),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setToast('Report submitted. Thank you!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, reportPath);
    }
  };

  const handleDeleteAccount = async (password?: string) => {
    const activeUser = auth.currentUser;
    if (!activeUser) return;

    const uidToDelete = activeUser.uid;
    const providerIds = activeUser.providerData.map((p) => p.providerId);
    const hasPassword = providerIds.includes('password');
    const hasGoogle = providerIds.includes('google.com');

    try {
      // Re-authenticate before deleting data so Auth deletion won't fail afterward
      if (hasPassword && activeUser.email && password) {
        const credential = EmailAuthProvider.credential(activeUser.email, password);
        await reauthenticateWithCredential(activeUser, credential);
      } else if (hasGoogle) {
        await reauthenticateWithPopup(activeUser, googleProvider);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('wrong-password') || msg.includes('invalid-credential')) {
        throw new Error('Incorrect password. Please try again.');
      }
      if (msg.includes('popup-closed-by-user')) {
        throw new Error('Verification popup was closed. Please try again.');
      }
      throw new Error('Could not verify your identity. Please sign out, sign back in, and try again.');
    }

    // Delete private and public profile documents while auth token is still valid
    await deleteDoc(doc(db, 'users_private', uidToDelete)).catch(() => {
      // Ignore missing private doc
    });
    await deleteDoc(doc(db, 'users', uidToDelete)).catch(() => {
      // Ignore missing public doc
    });

    try {
      await deleteUser(activeUser);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('requires-recent-login')) {
        throw new Error('For security, please sign out, sign back in, and try deleting again.');
      }
      throw new Error('Unable to delete your sign-in account right now. Please try again.');
    }

    // Clear all local state and return to the sign-in / sign-up screen
    setProfile(null);
    setPrivateSettings(null);
    setRegisteredMembers([]);
    setRequestsOut([]);
    setRequestsIn([]);
    setSessionsOut([]);
    setSessionsIn([]);
    setReviews([]);
    setSelectedMember(null);
    setOpenSessionId(null);
    setSection('home');
    setAccountDeletedNotice('Your account has been permanently deleted.');
  };

  const handleRefreshUsbSafety = async () => {
    const status = await getNativeUsbSafety();
    if (status) {
      setUsbSafety(status);
    }
  };

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('Location services unavailable on this device.');
      return;
    }
    setLocating(true);
    setLocationNotice('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const approxLat = jitterCoordinate(pos.coords.latitude, 0.0005);
        const approxLng = jitterCoordinate(pos.coords.longitude, -0.0004);
        setCenter({ lat: approxLat, lng: approxLng });
        setLocationNotice('Centered near your approximate area (exact coordinates stay hidden).');
        setLocating(false);
        void handleUpdateProfile({
          approxLat,
          approxLng,
          approxAreaLabel: 'Near you (approx.)',
        });
        void handleUpdatePrivate({ locationSharingEnabled: true });
      },
      () => {
        setLocating(false);
        setLocationNotice('Location permission declined. Showing default community area.');
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const handleSendRequest = async (payload: {
    provider: MemberProfile;
    method: ShareMethod;
    requestedMinutes: number;
    targetPct: number;
    meetupNote: string;
  }) => {
    if (!user || !profile) return;
    const reqPath = 'requests';
    try {
      await addDoc(collection(db, reqPath), {
        requesterId: user.uid,
        requesterName: sanitizeText(profile.displayName, VALIDATION_LIMITS.displayNameMax),
        requesterPhoto: sanitizePhotoUrl(profile.photoUrl || ''),
        requesterDevice: sanitizeText(
          profile.deviceModel || 'Android Phone',
          VALIDATION_LIMITS.deviceModelMax,
        ),
        requesterBatteryPct: clampNumber(profile.currentBatteryPct, 0, 100),
        providerId: payload.provider.uid,
        providerName: sanitizeText(
          payload.provider.displayName,
          VALIDATION_LIMITS.displayNameMax,
        ),
        providerPhoto: sanitizePhotoUrl(payload.provider.photoUrl || ''),
        providerDevice: sanitizeText(
          payload.provider.deviceModel || 'Smartphone',
          VALIDATION_LIMITS.deviceModelMax,
        ),
        providerBatteryPct: clampNumber(payload.provider.currentBatteryPct, 0, 100),
        method: payload.method,
        requestedMinutes: clampNumber(payload.requestedMinutes, 5, 120),
        targetPct: clampNumber(payload.targetPct, 5, 100),
        meetupNote: sanitizeText(payload.meetupNote, VALIDATION_LIMITS.meetupNoteMax),
        status: 'pending',
        isSampleHost: Boolean(payload.provider.isSampleHost),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setToast(`Request sent to ${payload.provider.displayName}.`);
      setSection('requests');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, reqPath);
    }
  };

  const handleUpdateRequestStatus = async (
    req: PowerRequest,
    status: PowerRequest['status'],
  ) => {
    const path = `requests/${req.id}`;
    try {
      await updateDoc(doc(db, path), {
        status,
        updatedAt: serverTimestamp(),
      });
      if (status === 'cancelled' && profile) {
        await updateDoc(doc(db, 'users', profile.uid), {
          cancelledSessions: profile.cancelledSessions + 1,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev ? { ...prev, cancelledSessions: prev.cancelledSessions + 1 } : prev,
        );
      }
      setToast(`Request ${status.replace('_', ' ')}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleStartSession = async (req: PowerRequest) => {
    if (!user || !profile) return;
    const sessPath = 'sessions';
    try {
      const created = await addDoc(collection(db, sessPath), {
        requestId: req.id,
        requesterId: req.requesterId,
        requesterName: req.requesterName,
        providerId: req.providerId,
        providerName: req.providerName,
        method: req.method,
        targetSpeed: profile.preferredSpeed,
        startProviderPct: req.providerBatteryPct,
        currentProviderPct: req.providerBatteryPct,
        minPreservePct: profile.minPreservePct,
        startRequesterPct: req.requesterBatteryPct,
        currentRequesterPct: req.requesterBatteryPct,
        meetupSpot: sanitizeText(
          req.meetupNote || 'Public meetup point',
          VALIDATION_LIMITS.meetupSpotMax,
        ),
        status: 'active',
        isSampleHost: req.isSampleHost,
        startedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'requests', req.id), {
        status: 'in_session',
        updatedAt: serverTimestamp(),
      });
      setOpenSessionId(created.id);
      setToast('Charging session started.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, sessPath);
    }
  };

  const handleUpdateSessionProgress = async (
    sess: PowerSession,
    providerPct: number,
    requesterPct: number,
  ) => {
    const path = `sessions/${sess.id}`;
    try {
      await updateDoc(doc(db, path), {
        currentProviderPct: clampNumber(providerPct, 0, 100),
        currentRequesterPct: clampNumber(requesterPct, 0, 100),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleEndSession = async (
    sess: PowerSession,
    reason: 'completed' | 'stopped_threshold',
  ) => {
    const path = `sessions/${sess.id}`;
    try {
      await updateDoc(doc(db, path), {
        status: reason,
        currentProviderPct: sess.currentProviderPct,
        currentRequesterPct: sess.currentRequesterPct,
        endedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'requests', sess.requestId), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Request may already be closed
      });
      if (profile) {
        await updateDoc(doc(db, 'users', profile.uid), {
          completedSessions: profile.completedSessions + 1,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev ? { ...prev, completedSessions: prev.completedSessions + 1 } : prev,
        );
      }
      setToast(
        reason === 'stopped_threshold'
          ? 'Session stopped at battery threshold.'
          : 'Session completed.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleReportIssue = async (sess: PowerSession, issue: string) => {
    const path = `sessions/${sess.id}`;
    try {
      await updateDoc(doc(db, path), {
        status: 'reported',
        issueReport: sanitizeText(issue, VALIDATION_LIMITS.issueMax),
        endedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setToast('Issue reported and session stopped.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSubmitReview = async (
    sess: PowerSession,
    rating: number,
    comment: string,
  ) => {
    if (!user || !profile) return;
    const revieweeId = sess.requesterId === user.uid ? sess.providerId : sess.requesterId;
    const revPath = 'reviews';
    try {
      await addDoc(collection(db, revPath), {
        sessionId: sess.id,
        reviewerId: user.uid,
        reviewerName: sanitizeText(profile.displayName, VALIDATION_LIMITS.displayNameMax),
        revieweeId,
        rating: clampNumber(rating, 1, 5),
        comment: sanitizeText(comment, VALIDATION_LIMITS.commentMax),
        isPublic: true,
        createdAt: serverTimestamp(),
      });
      setToast('Thank you for rating your session.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, revPath);
    }
  };

  // --- Auth gate ---
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F4] dark:bg-[#070A08]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#5A6B60] dark:text-[#96A89C]">
          <BrandLogo sizeClass="w-8 h-8" />
          Loading LendAVolt...
        </div>
      </div>
    );
  }

  if (!user || !user.emailVerified) {
    return (
      <OnboardingAuth
        currentUser={user}
        initialNotice={accountDeletedNotice}
        onEmailVerified={() => setVerificationTick((v) => v + 1)}
        onTosAccepted={() => {
          tosAcceptedRef.current = true;
          setAccountDeletedNotice('');
        }}
      />
    );
  }

  const appShell = (
    <div className="min-h-screen bg-[#F4F6F4] dark:bg-[#070A08] text-[#0E1511] dark:text-[#ECF1ED] flex flex-col">
      {/* Offline notice banner */}
      {!isOnline && (
        <div
          role="status"
          className="bg-[#18211B] border-b border-amber-500/35 text-amber-200 px-4 py-2 text-xs text-center sticky top-0 z-50 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{t.offlineNotice}</span>
        </div>
      )}

      {/* Demo Key Quota Banner (Case A) */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop left navigation rail */}
        <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 border-r border-[#DCE3DD] dark:border-[#19211C] bg-white dark:bg-[#0A0E0C] px-4 py-6 justify-between sticky top-0 h-screen">
          <div className="space-y-8">
            <div className="px-3 flex items-center gap-2.5">
              <BrandLogo sizeClass="w-8 h-8" />
              <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
                LendAVolt
              </span>
            </div>

            <nav className="space-y-1" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const showCount = item.id === 'requests' && pendingIncomingCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-medium flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#E9F6EE] dark:bg-[#132419] text-[#15803D] dark:text-[#4ADE80] font-semibold'
                        : 'text-[#54665A] dark:text-[#93A498] hover:bg-[#F2F6F3] dark:hover:bg-[#121814] hover:text-[#0E1511] dark:hover:text-[#ECF1ED]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      {navLabels[item.id]}
                    </span>
                    {showCount && (
                      <span className="font-mono text-xs tabular-nums text-amber-600 dark:text-amber-400">
                        {pendingIncomingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <p className="px-3 text-[11px] leading-relaxed text-[#6B7D71] dark:text-[#788A7E]">
            Android battery-efficient OLED design · Approximate locations only
          </p>
        </aside>

        {/* Main workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact mobile top bar with Android 15/17 safe-area inset */}
          <header className="lg:hidden sticky top-0 z-30 pt-safe pb-3 px-4 min-h-[56px] flex items-center justify-between bg-[#F4F6F4] dark:bg-[#070A08] border-b border-[#DCE3DD] dark:border-[#19211C]">
            <div className="flex items-center gap-2.5 shrink-0">
              <BrandLogo sizeClass="w-7 h-7" />
              <span className="font-display text-base font-bold tracking-tight whitespace-nowrap">
                LendAVolt
              </span>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#5A6B60] dark:text-[#8E9F93]">
              {profile ? `${profile.currentBatteryPct}%` : ''}
            </span>
          </header>

          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-5 lg:pt-8 pb-28 lg:pb-10">
            {profileError ? (
              <div className="py-16 max-w-md mx-auto text-center space-y-4">
                <p className="text-sm font-semibold text-[#0E1511] dark:text-[#ECF1ED]">
                  Unable to load your profile
                </p>
                <p className="text-xs text-[#5A6B60] dark:text-[#8E9F93] leading-relaxed break-words">
                  {profileError}
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setVerificationTick((v) => v + 1)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#22C55E] text-[#051B0C] text-xs font-semibold cursor-pointer"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut(auth)}
                    className="min-h-[42px] px-4 rounded-xl border border-[#CBD6CE] dark:border-[#26322A] text-xs font-medium text-[#5A6B60] dark:text-[#96A89C] cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              </div>
            ) : profileLoading || !profile ? (
              <div className="py-20 text-center text-sm text-[#5A6B60] dark:text-[#8E9F93]">
                Setting up your LendAVolt profile...
              </div>
            ) : section === 'home' ? (
              <HomeView
                profile={profile}
                batterySupported={batterySupported}
                isChargingDevice={isChargingDevice}
                dischargingMinutes={dischargingMinutes}
                hardwareInfo={hardwareInfo}
                usbSafety={usbSafety}
                onRefreshUsbSafety={handleRefreshUsbSafety}
                activeSession={activeSession}
                pendingIncomingCount={pendingIncomingCount}
                nearbyAvailableCount={
                  allNearbyMembers.filter((m) => m.availableForSharing).length
                }
                onUpdatePrefs={handleUpdateProfile}
                onOpenNearby={() => setSection('nearby')}
                onTriggerSos={handleTriggerSos}
                onOpenRequests={() => setSection('requests')}
                onOpenActiveSession={() => {
                  if (activeSession) setOpenSessionId(activeSession.id);
                }}
              />
            ) : section === 'nearby' ? (
              <NearbyView
                members={allNearbyMembers}
                center={center}
                locating={locating}
                locationNotice={locationNotice}
                isDark={isDark}
                quotaExceeded={quotaExceeded}
                sosResetSignal={sosResetSignal}
                onRequestLocation={handleRequestLocation}
                onSelectMember={(member) => setSelectedMember(member)}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
              />
            ) : section === 'requests' ? (
              <RequestsView
                requests={allRequests}
                currentUid={uid}
                onAccept={(req) => handleUpdateRequestStatus(req, 'accepted')}
                onDecline={(req) => handleUpdateRequestStatus(req, 'declined')}
                onCancel={(req) => handleUpdateRequestStatus(req, 'cancelled')}
                onStartSession={handleStartSession}
              />
            ) : section === 'activity' ? (
              <ActivityView
                sessions={allSessions}
                currentUid={uid}
                reviewedSessionIds={reviewedSessionIds}
                profile={profile}
                reviewsReceived={reviews.filter((r) => r.revieweeId === uid)}
                onOpenSession={(sess) => setOpenSessionId(sess.id)}
              />
            ) : (
              <ProfileView
                profile={profile}
                privateSettings={privateSettings}
                reviews={reviews.filter((r) => r.revieweeId === uid)}
                sessions={allSessions}
                blockedUserIds={blockedUserIds}
                isDark={isDark}
                accentScheme={accentScheme}
                soundAlertsEnabled={soundAlertsEnabled}
                distanceUnit={distanceUnit}
                onToggleTheme={() => setIsDark((v) => !v)}
                onChangeAccent={setAccentScheme}
                onToggleSoundAlerts={setSoundAlertsEnabled}
                onChangeDistanceUnit={setDistanceUnit}
                onOpenWelcomeTour={() => setShowWelcomeTour(true)}
                onSaveProfile={handleUpdateProfile}
                onSavePrivate={handleUpdatePrivate}
                onUnblockUser={handleUnblockUser}
                onSubmitBugReport={handleSubmitBugReport}
                onSignOut={async () => {
                  await signOutNativeGoogleIfPresent();
                  await signOut(auth);
                }}
                onDeleteAccount={handleDeleteAccount}
                userEmail={user.email}
                hasPasswordProvider={user.providerData.some((p) => p.providerId === 'password')}
                hasGoogleProvider={user.providerData.some((p) => p.providerId === 'google.com')}
              />
            )}
          </main>
        </div>
      </div>

      {/* Fixed Android Material 3 bottom tab bar with gesture-bar inset */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-auto min-h-[64px] pt-2 pb-safe bg-white dark:bg-[#0B0F0D] border-t border-[#DCE3DD] dark:border-[#1A231D] grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          const showBadge = item.id === 'requests' && pendingIncomingCount > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active
                  ? 'text-[#16A34A] dark:text-[#4ADE80]'
                  : 'text-[#64756A] dark:text-[#84958A]'
              }`}
            >
              <span className="relative">
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                {showBadge && (
                  <span
                    aria-label={`${pendingIncomingCount} pending requests`}
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-500 text-[#111111] text-[9px] font-bold font-mono tabular-nums flex items-center justify-center leading-none shadow-sm"
                  >
                    {pendingIncomingCount > 9 ? '9+' : pendingIncomingCount}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium tracking-tight leading-none">
                {navLabels[item.id]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Toast confirmation */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0E1511] dark:bg-[#ECF1ED] text-white dark:text-[#070A08] text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Member profile + request sheet */}
      {selectedMember && profile && (
        <MemberDetailSheet
          member={selectedMember}
          currentUserProfile={profile}
          reviews={reviews.filter((r) => r.revieweeId === selectedMember.uid)}
          isBlocked={blockedUserIds.includes(selectedMember.uid)}
          isFavorite={favoriteIds.includes(selectedMember.uid)}
          onToggleFavorite={handleToggleFavorite}
          onBlockUser={handleBlockUser}
          onReportMember={handleSubmitBugReport}
          onClose={() => setSelectedMember(null)}
          onSendRequest={handleSendRequest}
        />
      )}

      {/* Active/past session monitor & live chat */}
      {openSession && profile && (() => {
        const partnerUid =
          openSession.requesterId === uid ? openSession.providerId : openSession.requesterId;
        const partnerMember = allNearbyMembers.find((m) => m.uid === partnerUid);
        const partnerApproxCoords =
          partnerMember &&
          partnerMember.approxLat !== undefined &&
          partnerMember.approxLng !== undefined
            ? { lat: partnerMember.approxLat, lng: partnerMember.approxLng }
            : null;
        const providerCapacityMah =
          openSession.requesterId === uid
            ? partnerMember?.batteryCapacityMah || 4500
            : profile.batteryCapacityMah || 4500;
        return (
          <SessionPanel
            session={openSession}
            currentUid={uid}
            currentName={profile.displayName}
            batteryTempC={hardwareInfo?.temperatureC}
            providerCapacityMah={providerCapacityMah}
            partnerApproxCoords={partnerApproxCoords}
            usbSafety={usbSafety}
            onRefreshUsbSafety={handleRefreshUsbSafety}
            onBlockUser={handleBlockUser}
            onClose={() => setOpenSessionId(null)}
            onUpdateProgress={handleUpdateSessionProgress}
            onEndSession={handleEndSession}
            onReportIssue={handleReportIssue}
            onSubmitReview={handleSubmitReview}
            alreadyReviewed={reviewedSessionIds.includes(openSession.id)}
          />
        );
      })()}

      {/* First-time 3-step welcome tour */}
      {showWelcomeTour && (
        <WelcomeTourModal
          onClose={() => {
            markWelcomeTourSeen();
            setShowWelcomeTour(false);
          }}
        />
      )}
    </div>
  );

  if (!mapsApiKey) {
    return appShell;
  }

  return (
    <APIProvider apiKey={mapsApiKey} language="en" region="US">
      {appShell}
    </APIProvider>
  );
}
