# LendAVolt — Easy APK Build Guide

You only need to do this once on your computer (Windows or Mac).

## 1. Install two free tools
- **Node.js (LTS version):** https://nodejs.org
- **Android Studio:** https://developer.android.com/studio

## 2. Open Terminal inside this folder
- **Windows:** Open this folder, click the address bar at the top, type `cmd`, and press **Enter**.
- **Mac:** Right-click this folder → **New Terminal at Folder**.

## 3. Run these commands one by one
```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap open android
```

*(Before `npm run build`, create a file named `.env` in this folder containing `VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key` so the Nearby map loads inside your APK.)*

## 4. Build the APK inside Android Studio
1. Wait for the loading bar at the bottom to finish (first time takes a few minutes).
2. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. Click **locate** when it finishes to get `app-debug.apk`.
4. Send `app-debug.apk` to your **Samsung Galaxy A05s** and tap it to install!

## 5. When testing Google / Email login in the APK
- Email/Password login works right away inside the APK.
- To allow the Nearby map's GPS button on Android 15, add `ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION` permissions to `android/app/src/main/AndroidManifest.xml`.
- For **Google Sign-In** inside an APK (since Google blocks web popups inside Android WebViews), use the native `@capacitor-firebase/authentication` plugin when you're ready.

## 6. Enable real hardware battery info & USB Safety Shield (native Android plugin)
To read real Android hardware battery specs (temperature, voltage, health, technology, charge counter, cycle count on Android 14+, and design capacity in mAh) **and** monitor live USB data-exposure risks (MTP/PTP file transfer, USB Debugging/ADB, tethering, and HID/storage peripherals):
1. Copy `android-plugin/HardwareBatteryPlugin.java` into:
   `android/app/src/main/java/com/lendavolt/app/HardwareBatteryPlugin.java`
2. Open `android/app/src/main/java/com/lendavolt/app/MainActivity.java` and register the plugin inside `onCreate` **before** `super.onCreate(savedInstanceState)`:
   ```java
   package com.lendavolt.app;

   import android.os.Bundle;
   import com.getcapacitor.BridgeActivity;

   public class MainActivity extends BridgeActivity {
       @Override
       public void onCreate(Bundle savedInstanceState) {
           registerPlugin(HardwareBatteryPlugin.class);
           super.onCreate(savedInstanceState);
       }
   }
   ```
3. Rebuild the APK in Android Studio (**Build → Build Bundle(s) / APK(s) → Build APK(s)**). LendAVolt automatically detects the plugin on launch and displays the live hardware card under **Your battery**.

