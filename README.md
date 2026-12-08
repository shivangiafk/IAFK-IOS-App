# Invest Aaj For Kal — Offline Demo APK

A mobile WebView wrapper around the local HTML preview for on-device layout review. It contains no network permission or backend. OTP delivery and financial actions are previews only. Biometric verification and device-credential verification use Android's system prompt. Fingerprints, face unlock, and screen-lock credentials must be enrolled in Android Settings; this app does not collect or store them.

## Build

Requires JDK 17, Android SDK Platform 37, Android SDK Build Tools 36.0.0, and Gradle 9.6.0. The build uses Android Gradle Plugin 9.4.0. Build a debug APK with `gradle assembleDebug` from this folder. The APK is written to `app/build/outputs/apk/debug/app-debug.apk`.
