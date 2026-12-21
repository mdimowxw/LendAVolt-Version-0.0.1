<div align="center">

# ⚡ LendAVolt

**Share spare battery when someone nearby hits 1%.**

A community-powered battery-sharing app for Android and the web — coordinate safe **USB-C PD** top-ups, **reverse wireless** shares, or lend spare **power banks & cables** in well-lit public places.

![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20Web-22C55E?style=flat-square&logo=android&logoColor=white)
![React](https://img.shields.io/badge/React-19-0F1411?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-0F1411?style=flat-square&logo=typescript&logoColor=3178C6)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-0F1411?style=flat-square&logo=firebase&logoColor=FFCA28)
![Capacitor](https://img.shields.io/badge/Capacitor-Android%20APK-0F1411?style=flat-square&logo=capacitor&logoColor=119EFF)
![License](https://img.shields.io/badge/Status-Early%20Preview%20v0.0.1-4ADE80?style=flat-square)

</div>

---

## ✨ What is LendAVolt?

Running out of battery while commuting, studying, or traveling is stressful — and not everyone carries a spare charger. **LendAVolt** connects nearby verified members who have extra battery charge **or** spare charging gear (power banks, USB-C, Micro-USB, Lightning cables, wall adapters, or Qi pads) to share in safe public spots.

Built with a **battery-efficient OLED dark interface** inspired by Android Material 3 (plus a crisp light mode toggle).

---

## 🚀 Key Features

- **🔋 Live Battery Ring & Threshold Controls** — Tracks live battery level, charging state, and OS-estimated remaining time. Set a *share down to* percentage and a *minimum preserve floor* so LendAVolt alerts you when to disconnect.
- **🔌 Spare Gear & Chargers to Lend** — Can't spare phone-to-phone battery? Toggle what you carry instead: **Power bank**, **USB-C**, **Micro-USB**, **Lightning**, **Wall plug**, or **Wireless pad**.
- **🧠 Native Android Hardware Battery Plugin** — Optional drop-in Capacitor Java plugin (`HardwareBatteryPlugin.java`) reads live **temperature**, **voltage**, **battery health**, **technology**, **charge counter**, **cycle count** (Android 14+), and **design capacity (mAh)** directly from Android.
- **🛡️ USB Safety Shield (Anti-Juice-Jacking)** — Inside the Android APK, monitors live USB data flags (`MTP`, `PTP`, `ADB`, `RNDIS`), USB Debugging state, and attached HID/storage peripherals so you're warned immediately if a charging cable exposes a data link—paired with a clear pre-charge safety checklist.
- **🗺️ Privacy-First Nearby Map & Filters** — Powered by Google Maps Platform. Filter helpers by **Available only**, **Gear / Bank**, **Wireless**, or **USB-C**, and sort by distance, trust score, or spare charge. Coordinates are intentionally jittered so exact home addresses are never exposed.
- **💬 Requests, Active Sessions & Live Chat** — Send charging requests, accept or decline, monitor charge progress in real time, coordinate public meetups in private session chat, and report issues if needed.
- **🛡️ Verified Accounts & Community Trust** — Email verification, completed/cancelled session counts, and post-session star ratings help build a reliable local network.

---

## 📱 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4 |
| **Maps** | Google Maps Platform (`@vis.gl/react-google-maps`) |
| **Auth & Database** | Firebase Authentication & Cloud Firestore |
| **Android Packaging** | Capacitor + custom `HardwareBatteryPlugin.java` |
| **Icons & Fonts** | Lucide Icons, Plus Jakarta Sans, DM Sans, JetBrains Mono |

---

## 🔐 Privacy & Safety Design

- **No exact addresses shared** — Locations are rounded/jittered to approximate neighborhood areas (`~150–250 m`).
- **Isolated PII collections** — Public profiles (`/users/{userId}`) exclude email addresses and privacy toggles; private account settings live in owner-only `/users_private/{userId}` documents.
- **Strict Firestore Security Rules** — Verified-account writes, bounded array/string validation, and participant-only access for requests, sessions, and chat messages.
- **Public meetups first** — LendAVolt reminds members to meet in well-lit public areas (transit hubs, libraries, cafés).

> **Note:** Always review and audit `firestore.rules` and API key restrictions before opening a public production launch.

---

## 🛠️ Run Locally (Web)

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Configure environment variables
cp .env.example .env
# Then add your Google Maps JavaScript API key to VITE_GOOGLE_MAPS_API_KEY

# 3. Start the dev server
npm run dev
```

---

## 📦 Build the Android APK

See [`BUILD_APK_GUIDE.md`](./BUILD_APK_GUIDE.md) for the complete walkthrough. Quick version:

```bash
# 1. Create .env with your Google Maps key
echo VITE_GOOGLE_MAPS_API_KEY=YOUR_KEY > .env

# 2. Build web bundle & add/sync Capacitor Android
npm install --legacy-peer-deps
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android --legacy-peer-deps
npx cap add android   # only needed the first time
npx cap sync android

# 3. Optional: Enable native hardware battery telemetry
# Copy android-plugin/HardwareBatteryPlugin.java -> android/app/src/main/java/com/lendavolt/app/
# Register registerPlugin(HardwareBatteryPlugin.class); in MainActivity.java

# 4. Open in Android Studio and build APK
npx cap open android
```

### Android Checklist
- **Google Maps Key:** Enable *Maps JavaScript API* and allow `https://localhost/*` if using HTTP referrer restrictions.
- **GPS Locate Button:** Add `ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION` to `android/app/src/main/AndroidManifest.xml`.
- **Sign-In:** Email/Password works immediately inside the APK. For Google Sign-In inside native Android WebViews, integrate `@capacitor-firebase/authentication`.

---

## ℹ️ Hardware Honesty

- **Wired USB-C PD** is the fastest cross-platform method between Android phones and iPhone 15+.
- **Reverse wireless charging** is limited to supported Android hardware (e.g., Pixel, Galaxy S series).
- **Web vs. Native APK:** Standard Android WebViews expose live battery percentage, charging state, and estimated discharging time. Hardware-level metrics (temperature, voltage, cycle count, health, design capacity in mAh) require the included native Java plugin, and `PowerProfile` capacity reading depends on OEM permissions.

---

## 🛣️ Roadmap

- [ ] Native Google Sign-In via `@capacitor-firebase/authentication`
- [ ] Push notifications for incoming charging requests & meetup messages
- [ ] Verified public campus/library meetup presets
- [ ] iOS Capacitor build & native BatteryInfo Swift plugin

---

<div align="center">

Built with curiosity and tested on real Android hardware (Android 15 & Android 17).  
*If you find LendAVolt useful, give this repo a ⭐!*

</div>
