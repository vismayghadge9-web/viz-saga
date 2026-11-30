# VIZ SAGA NEXUS for Android

This Android app shell loads the official VIZ SAGA NEXUS website at https://viz-saga.vercel.app/ and reuses its existing Supabase-backed account and platform services.

## Build a debug APK

From this directory with JDK 17, Android SDK (API 35) and Gradle 8.9 installed:

```sh
gradle --no-daemon assembleDebug
```

Output: `app/build/outputs/apk/debug/app-debug.apk`.

## GitHub Actions

Push changes to `android/viz-saga-nexus` or manually run **Build VIZ SAGA NEXUS Android APK** from the Actions tab. Download the `viz-saga-nexus-debug-apk` artifact.

## Important

- This is a first test build, not a Play Store release.
- The app requires internet access and currently loads the live website.
- Debug APKs are not the final signed release package.
- Test login/session persistence, community uploads, tournaments, external links, back navigation and Android device compatibility before public distribution.
- Keep signing keys and passwords out of the repository. Configure release signing with protected GitHub secrets only when preparing a release.
