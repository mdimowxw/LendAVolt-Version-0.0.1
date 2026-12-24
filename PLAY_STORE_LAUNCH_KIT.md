# LendAVolt — Google Play Store Launch & Growth Kit

Everything you need to move from a working Android project to a live, trusted Google Play Store release — plus a zero-budget plan to get real users.

---

## 1. Before You Pay the $25 Fee (Two Important Real-World Rules)

1. **Developer Account Age (18+):** Google Play Console requires the verified account holder (government ID check) to be at least **18 years old**.
   - **If you want to publish in late Dec / Jan:** Ask a parent or legal guardian (18+) to register and verify the Play Console account with you.
   - **If you want it solely in your own name:** Wait until May when you turn 18, and spend Jan–Apr building your beta waitlist, landing page, and social videos.
2. **The 12 Testers / 14 Days Rule:** Brand-new **personal** Play Console accounts must run a **Closed Test with at least 12 testers opted in continuously for 14 full days** before Google unlocks the *Apply for production* button.
   - Recruit 15–20 friends, classmates, and family members so you still stay above 12 even if a few uninstall.
   - Remind them to open the app a few times across the 2 weeks and share honest feedback (Google asks what you improved during testing).

---

## 2. The "Certificates for Trust" (No Paid Certificate Needed!)

You do **NOT** need to buy an SSL certificate or code-signing certificate from anyone. Google gives you everything inside Android Studio & Play Console:

1. **Upload Keystore (`.jks` file) — FREE**
   - In Android Studio: **Build → Generate Signed App Bundle or APK → Android App Bundle (`.aab`) → Create new...**
   - Save the `.jks` file, alias, and password in **two safe places** (e.g. Google Drive + USB stick). Never share it or commit it to GitHub.
2. **Google Play App Signing — FREE (Automatic)**
   - When you upload your first `.aab` to Play Console, opt in to **Play App Signing**. Google holds the final release key that proves to every Android phone your app is officially from LendAVolt.
3. **Copy your Play Store SHA-1 into Firebase (CRITICAL for Google Sign-In)**
   - In Play Console → **Setup → App signing → App signing key certificate**, copy **SHA-1** and **SHA-256**.
   - Paste both into **Firebase Console → Project settings → Your apps → Android (`com.lendavolt.app`)**.
   - Download the updated `google-services.json` if prompted so Google Sign-In works in the Play Store build (not just debug builds!).
4. **Lock your Google Maps API key**
   - In Google Cloud Console → **APIs & Credentials → your Maps key → Application restrictions → Android apps**.
   - Add package `com.lendavolt.app` + your Play App Signing SHA-1 (and keep your debug SHA-1 for local testing).

---

## 3. Ready-to-Paste Play Store Listing (ASO Optimized)

- **App Name** *(28 / 30 chars)*:
  `LendAVolt: Battery Sharing`
- **Short Description** *(78 / 80 chars)*:
  `Share or borrow phone battery nearby via USB-C or wireless in safe spots.`
- **Category:** `Social` or `Communication` (or `Tools`)
- **Full Description:**
  > Running low on battery away from home or school? **LendAVolt** connects you with nearby community members willing to lend spare phone charge, a power bank, or an extra cable — safely in public places.
  >
  > **Key Features**
  > - **Nearby Helpers Map & List:** Find available members using approximate locations only (your exact GPS and home address stay hidden).
  > - **Emergency Low-Battery SOS:** One-tap alert under 20% to reach the closest available helper fast.
  > - **Live Charging Session:** Track elapsed time, estimated mAh delivered, target battery %, quick-tap meetup replies, and a 4-digit meetup match code.
  > - **Battery & USB Safety Shield:** Get overheat warnings, battery care tips, and real-time Android USB transfer/debugging alerts so you always stay in "Charging only" mode.
  > - **Community Trust & Safety:** Verified emails, 1–5 star ratings, helper badges, block & report tools, and preset safe public meetup spots (cafes, libraries, plazas).
  > - **6 Languages Built In:** English, Български, Deutsch, Español, Français, and Türkçe.
  > - **Battery-Friendly OLED Dark Mode:** Plus 5 accent themes and instant in-app account deletion.

---

## 4. Exact URLs to Host & Paste in Play Console

After deploying your web build (`dist/`) to a free HTTPS host like **Firebase Hosting**, **Netlify**, **Vercel**, or **GitHub Pages**, paste these two pages that are already built inside `public/`:

- **Privacy Policy URL:** `https://YOUR-DOMAIN/privacy-policy.html`
- **Delete Account URL:** `https://YOUR-DOMAIN/delete-account.html`

---

## 5. Pre-Filled Play Console Data Safety Answers

- **Does your app collect or share user data?** Yes
- **Is all user data encrypted in transit?** Yes (HTTPS / TLS via Firebase & Google Maps)
- **Can users request data deletion?** Yes (in-app *Account → Delete account* + `/delete-account.html`)
- **Data types collected** *(check "Collected", leave "Shared" unchecked — we do not sell data)*:
  - **Location:** Approximate location *(App functionality, optional)*
  - **Personal info:** Name, Email address, User IDs *(Account management & App functionality)*
  - **Photos & videos:** Photos *(optional profile picture — App functionality)*
  - **Messages:** Other in-app messages *(meetup session chat — App functionality)*
  - **App info & performance:** User-submitted bug/safety reports *(App functionality)*
  - **Device or other IDs:** Device model / platform *(App functionality)*
- **Content Rating (IARC):** Likely `Teen` or `Everyone` (because users can chat and meet — answer "Yes" to *Users can interact*).
- **Target Audience:** `13+` or `16+` / `18+` (do **not** select under-13, otherwise Google Play's strict Families Policy applies).

---

## 6. How to Make the Algorithm Notice LendAVolt (Zero Budget)

1. **Tell the real story (Short-Form Video: TikTok, Reels, YouTube Shorts):**
   - Your biggest superpower isn't a fancy ad budget — it's that you're a **17-year-old student building your dream app before turning 18**. People *love* rooting for that!
   - Keep videos 15–30 seconds with a fast hook in the first 2 seconds:
     - *"POV: your phone hits 2% in town so you borrow charge from a stranger."*
     - *"Day 1 of trying to launch my community battery-sharing app before I turn 18."*
     - *"I built an app that warns you if someone's charging cable tries to steal your data."*
   - End every video with a simple question people want to comment on (*"Would you lend someone 15% of your phone battery? Yes or no?"*). Comments boost reach far more than likes.
2. **Win your first neighborhood before the world:**
   - A battery-sharing app feels magic when **your friends, school, and local town** are on it. Put QR codes on a couple of simple flyers (with school permission) and send invites to 2–3 group chats.
3. **Trigger the Google Play algorithm:**
   - Play Store ranks apps on **keyword relevance + conversion rate (screenshots!) + crash-free rate + retention**.
   - Upload 4–6 clean phone screenshots (1080×1920) showing: Home Battery HUD, Nearby Map, Live Session Match Code + Timer, USB Safety Shield, and Account Badges/Themes.
   - Reply to **every single review** politely within 24 hours — active developer replies noticeably boost trust and downloads.
4. **Update regularly:**
   - Ship small real updates every 2–3 weeks (bug fixes, new languages, UI polish). Active apps get re-indexed and recommended more often.

---

## 7. Quick Checklist Before Uploading Your `.aab`

- [ ] Update `versionCode` (integer, e.g. `1`) and `versionName` (e.g. `1.0.0`) in `android/app/build.gradle`.
- [ ] Replace launcher icons using Android Studio's **Image Asset** tool with `public/assets/aistudio/LendAVolt_original_logo_512x512_b6002f72.png`.
- [ ] Build the signed **`.aab`** (**Generate Signed App Bundle or APK → Android App Bundle**).
- [ ] Host `public/privacy-policy.html` & `public/delete-account.html` on HTTPS.
- [ ] Add your **Play App Signing SHA-1** to Firebase Console & restrict your Google Maps API key.
- [ ] Check off the **12 testers × 14 days** closed testing run and verify zero crashes on a real phone!
