# Shred Clips

Expo (React Native) app with Feed, Camera, and Settings tabs, plus Clips and clip editing (non-destructive trim metadata).

## Run

```bash
npm start
```

Then open in Expo Go or run `npm run ios` / `npm run android` (requires native toolchain or device).

### “No script URL provided” / `unsanitizedScriptURLString = (null)` (iOS)

In **Debug**, the app loads JavaScript from **Metro** (Expo’s dev server). If you press **Run** in Xcode while Metro is **not** running (or the phone cannot reach your Mac), you get this error. The RedBox “presentation is in progress” line is a side effect of that failure.

**Do this:**

1. In a terminal at the project root, start the bundler **first** and leave it running:
   ```bash
   npx expo start
   ```
2. Then run the app — either:
   - **Xcode:** Run (▶) again with the scheme set to **Debug**, or  
   - **CLI (often easier on a real device):** `npx expo run:ios` or `npx expo run:ios --device`

**Physical iPhone:** The app talks to Metro on your Mac. Use the **same Wi‑Fi** as the Mac. If it still fails, in the in-app dev menu (shake device) set the bundler to your Mac’s **LAN IP** and port **8081** (the address `npx expo start` prints under “Metro waiting on…”).

**Release builds** do not use Metro; they need an **embedded** JS bundle (e.g. `eas build` or an archive flow that runs the export/embed step). Opening a **Release** run in Xcode without that bundle will show the same class of error.

## Native builds (camera / mic)

Camera and microphone need a **development build** or **production build**; use Expo’s native project generation or EAS.

- **Local native projects:** `npm run prebuild` (or `npm run prebuild:clean` to regenerate). Then open `ios/` in Xcode or build `android/` with Gradle.
- **EAS Build:** configure your Expo account and run `eas build` per [Expo EAS documentation](https://docs.expo.dev/build/introduction/).

`app.json` includes the `expo-camera` config plugin and iOS usage descriptions for camera and microphone.

## Install on a physical device

Native `ios/` and `android/` folders are generated with **`npx expo prebuild`**. A **release APK** has been built for Android.

### Android

Release APK path:

`android/app/build/outputs/apk/release/app-release.apk`

1. Enable **Developer options** and **USB debugging** on the phone.
2. Connect via USB (or use Wi‑Fi debugging in Android Studio).
3. Install:

   ```bash
   adb install -r android/app/build/outputs/apk/release/app-release.apk
   ```

To rebuild the APK after code changes:

```bash
cd android && ./gradlew assembleRelease
```

### iOS

1. Open **`ios/shredclips.xcworkspace`** in Xcode (not the `.xcodeproj` alone).
2. Select the **shredclips** scheme and your **iPhone** as the run destination.
3. In **Signing & Capabilities**, pick your **Team** so Xcode can sign the app.
4. Press **Run** (▶). The first install may require trusting the developer profile on the device (**Settings → General → VPN & Device Management**).

Alternatively, from the project root with a device connected:

```bash
npx expo run:ios --device
```
