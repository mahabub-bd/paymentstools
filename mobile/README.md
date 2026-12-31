# Payment Workbench — Android Mobile App

Native React Native (Expo + TypeScript) Android application for **Payment Workbench** ([paybench.dev](https://paybench.dev)). Shares the core TypeScript cryptographic, ISO 8583, and EMV engines directly from `../src/utils` and `../src/data`.

## Features

- **4-Tab Material 3 Navigation:** Home dashboard, All Tools directory (List/Grid toggle), Pinned & Recent, and Instant Search with quick-filter chips
- **Sibling-Tool Quick Switcher:** Jump between related tools inside the same category with one tap
- **100% Offline Hermes Bundle:** Runs locally on Android without any server or Metro connection
- **Native BanglaQR / EMVCo Camera Scanner:** Live QR scanning via `expo-camera`
- **Compact APK Packaging:** Single-ABI `arm64-v8a` release APK (~13 MB) with R8 minification, resource shrinking, and compressed native libraries

## Prerequisites

- **Node.js 22+**
- **JDK 17** (e.g., `JAVA_HOME=C:\way4\java`)
- **Android SDK** (API 35–37, Build Tools 37.0.0, NDK `27.1.12297006`, CMake `3.22.1`)

## Local Development

```bash
cd mobile
npm install
npx tsc --noEmit
npm start
```

## Building a Standalone Android Release APK Locally

1. Ensure `mobile/android/local.properties` points to your Android SDK:
   ```properties
   sdk.dir=C\:\\Users\\<your-user>\\AppData\\Local\\Android\\Sdk
   ```

2. Run the Gradle release build (PowerShell):
   ```powershell
   $env:JAVA_HOME = 'C:\way4\java'
   $env:ANDROID_HOME = 'C:\Users\way4u10\AppData\Local\Android\Sdk'
   $env:EXPO_NO_TELEMETRY = '1'
   Set-Location 'mobile\android'
   .\gradlew.bat assembleRelease --no-daemon
   ```

3. Output APK:
   ```text
   mobile/android/app/build/outputs/apk/release/app-release.apk
   ```

### Multi-ABI Build (Optional)

By default, `mobile/android/gradle.properties` targets `arm64-v8a` (64-bit Android phones) to keep the APK compact (~13 MB). To include 32-bit phones or emulators without editing files:

```powershell
.\gradlew.bat assembleRelease --no-daemon "-PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64"
```

### Installing via ADB

```powershell
adb install -r mobile\android\app\build\outputs\apk\release\app-release.apk
```

### Windows Build Note

`mobile/android/app/build.gradle` sets `-DCMAKE_OBJECT_PATH_MAX=250` under `defaultConfig.externalNativeBuild.cmake.arguments` so CMake hashes long Fabric codegen object paths cleanly under Windows' 260-character `MAX_PATH` limit when `LongPathsEnabled` is `0`.
