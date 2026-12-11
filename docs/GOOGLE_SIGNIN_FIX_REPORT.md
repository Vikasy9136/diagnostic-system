# LabSetu Phlebo App — Native Google Sign-In Fix Report

**Date**: 2026-12-11  
**Package Name**: `com.diagnostic.phleboapp`

---

## 1. Firebase & OAuth Configuration Fixed
- Extracted signing certificate hashes from the signed EAS Android artifact (`eas_signed.aab`):
  - **SHA-1**: `36:85:FE:0B:C5:88:DE:9A:54:40:53:2E:B3:A5:AB:EF:BF:87:B2:DB`
  - **SHA-256**: `F1:69:F1:FE:74:B4:2D:00:82:26:BB:0C:1A:A1:2B:18:7B:4F:4F:87:69:A6:77:74:DC:BE:9B:5F:8E:49:6F:86`
- Registered both SHA-1 and SHA-256 on Firebase Android app `1:125622512041:android:5b37da8831aecea14cbcb8` (`labsetu-diagnostics`).
- Downloaded updated `apps/phlebo-app/google-services.json` containing:
  - Android OAuth Client (`client_type: 1`): `125622512041-r2cbct9as841rlv7822v9trpfgpnrqh4.apps.googleusercontent.com`
  - Web OAuth Client (`client_type: 3`): `125622512041-3cl3caegco0hbu8sadqd2960q41c5sql.apps.googleusercontent.com`
- Configured `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=125622512041-3cl3caegco0hbu8sadqd2960q41c5sql.apps.googleusercontent.com` in `.env` and as default in `nativeGoogleAuth.ts`.

## 2. Native Service & Dev Client Changes
- **`apps/phlebo-app/services/nativeGoogleAuth.ts`**:
  - Removed all `expo-web-browser` / `expo-linking` browser OAuth fallback from the Android native flow.
  - Added safe `TurboModuleRegistry.get('RNGoogleSignin')` + `Constants.appOwnership === 'expo'` check before loading `@react-native-google-signin/google-signin` so missing native binaries return a clean `NATIVE_MODULE_UNAVAILABLE` message without throwing `Invariant Violation`.
  - Configured `GoogleSignin.configure({ webClientId, offlineAccess: false })` once, enforced duplicate-tap guard (`signInInProgress`), and handled Play Services, cancellation, `DEVELOPER_ERROR` (code `10`), `MISSING_ID_TOKEN`, network errors, and Firebase auth errors cleanly.
- **`apps/phlebo-app/package.json`**:
  - Installed `expo-dev-client` compatible with Expo SDK 58 so `eas build --profile development --platform android` produces a working native development APK with `RNGoogleSignin`.
