# LendAVolt Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Isolation (Split Collections):** Public user discovery profiles (`/users/{userId}`) never contain email addresses, phone numbers, or exact street addresses. All PII (`email`, `tosAccepted`, `locationSharingEnabled`) resides strictly in `/users_private/{userId}` readable/writable only by `request.auth.uid == userId`.
2. **Email Verification Gate:** All standard write operations require `request.auth.token.email_verified == true`.
3. **Self-Only Profile Ownership:** Only the authenticated owner (`request.auth.uid == userId`) can create or update their `/users/{userId}` document. `uid` and `createdAt` are immutable.
4. **Scoped Discovery Queries:** `allow list` on `/users` strictly requires `resource.data.availableForSharing == true` so unavailable users cannot be enumerated.
5. **Participant-Only Requests & Sessions:** Only `requesterId` or `providerId` can read, list, or mutate a `/requests/{requestId}` or `/sessions/{sessionId}` document.
6. **Master Gate Messaging:** Messages under `/sessions/{sessionId}/messages/{messageId}` require `get()` on the parent session verifying `request.auth.uid` is either `requesterId` or `providerId`.
7. **Temporal & Schema Integrity:** All `createdAt` and `updatedAt` timestamps must match `request.time`. All strings enforce explicit `.size()` bounds. No shadow fields are permitted (`hasOnly`).
8. **Terminal State Locking:** Once a `ChargingRequest` reaches `declined`, `cancelled`, or `completed`, or a `ChargingSession` reaches `completed`, `stopped_threshold`, or `reported`, no further state mutations are permitted.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile:** User A creates `/users/userB` with `uid: "userB"`. Expected: `PERMISSION_DENIED`.
2. **PII Leak Attempt:** User A reads `/users_private/userB`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection:** User A updates `/users/userA` injecting `trustScore: 5.0` and `isAdmin: true`. Expected: `PERMISSION_DENIED`.
4. **Unverified Email Write:** Unverified email user attempts to create `/requests/req1`. Expected: `PERMISSION_DENIED`.
5. **ID Poisoning:** Client writes `/users/` with a 500-character ID or invalid characters (`foo$bar`). Expected: `PERMISSION_DENIED`.
6. **Client Timestamp Forgery:** Client creates `/requests/req1` with `createdAt` set to a past date string instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
7. **Cross-User Request Spoofing:** User A creates `/requests/req1` with `requesterId: "userB"`. Expected: `PERMISSION_DENIED`.
8. **Unauthorized Accept:** Requester attempts to set `status: "accepted"` on a real peer-to-peer request (`isSampleHost: false`). Expected: `PERMISSION_DENIED`.
9. **Terminal State Reopen:** Participant updates a `completed` session back to `active`. Expected: `PERMISSION_DENIED`.
10. **Session Eavesdropping:** User C reads `/sessions/sess1/messages/msg1` where User C is neither requester nor provider. Expected: `PERMISSION_DENIED`.
11. **Value Poisoning:** User A updates `meetupNote` on `/requests/req1` with a 5,000-char string or non-string boolean. Expected: `PERMISSION_DENIED`.
12. **Blanket User List Scraping:** Client runs `getDocs(collection(db, 'users'))` without `where('availableForSharing', '==', true)`. Expected: `PERMISSION_DENIED`.
