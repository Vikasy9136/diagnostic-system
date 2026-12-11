# LabSetu Phlebo App — Google Sign-In Android Test Report

**Test Date**: 2026-12-11  
**App**: LabSetu Partner / Phlebo (`com.diagnostic.phleboapp`)

---

## 1. Automated & Static Verification (Executed)
- **TypeScript (`npm run typecheck --workspace=apps/phlebo-app`)**: **PASS** (`tsc --noEmit`, 0 errors).
- **Firebase Android OAuth (`google-services.json`)**: **PASS** (`client_type: 1` with EAS SHA-1 `3685fe0bc588de9a5440532eb3a5abefbf87b2db` and `client_type: 3` Web Client ID verified).
- **Expo Config Plugin**: `@react-native-google-signin/google-signin` verified in `apps/phlebo-app/app.json`.

## 2. Physical Android Device Testing Status
- **Connected ADB Devices (`adb devices`)**: `0` devices attached on this workstation at test time.
- **Status**: **PENDING PHYSICAL DEVICE QA** — Native Google Account Picker, Firebase `signInWithCredential`, cancellation, network error, and account switching must be verified on a real Android device using the newly built development APK (`eas build --profile development --platform android`) before final Indus Appstore resubmission.
- **Note for Indus Appstore App Signing**: If Indus Appstore re-signs the uploaded `.aab` with an Indus-managed distribution key, copy the Indus App Signing SHA-1 from the Indus Developer Console and register it in Firebase Console (`1:125622512041:android:5b37da8831aecea14cbcb8`), then re-download `google-services.json`.
