# VIZ SAGA NEXUS for Android

Native Android WebView shell for the VIZ SAGA NEXUS web experience.

- Package: `com.vizsaga.nexus`
- Minimum Android: 7.0 (API 24)
- Build JDK: 17
- Default website: `https://playvizsaga.in/`

Run the **Build VIZ SAGA NEXUS APK** workflow in GitHub Actions and provide the publicly deployed NEXUS URL. Download the `viz-saga-nexus-android-apk` artifact and install `app-debug.apk`.

The workflow is manual-only; it does not deploy the website or publish to Google Play. This first output is a debug APK. A signed release build and Play Store setup are separate release steps.
