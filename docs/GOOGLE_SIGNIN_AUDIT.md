# LabSetu Phlebo App — Google Sign-In Audit

**Audit Date**: 2026-12-11  
**App**: LabSetu Partner / Phlebo App (`diagnostic-platform/apps/phlebo-app`)  
**Package Name**: `com.diagnostic.phleboapp`  
**Expo SDK / React Native**: `~58.0.24` / `0.88.1`  
**Firebase Project**: `labsetu-diagnostics` (`1:125622512041:android:5b37da8831aecea14cbcb8`)  
**EAS Project ID**: `e5bd37ce-6506-43ec-8199-3ca004bc234a`

---

## 1. Root Causes Identified

1. **`RNGoogleSignin` Missing in Expo Go (`Invariant Violation`)**:
   - `@react-native-google-signin/google-signin` (`^17.0.0`) is a native TurboModule (`RNGoogleSignin`).
   - Testing in standard **Expo Go** does not include `RNGoogleSignin` in the binary, and `nativeGoogleAuth.ts` previously imported the JS module dynamically without checking `Constants.appOwnership === 'expo'` or `TurboModuleRegistry.get('RNGoogleSignin')`, causing `TurboModuleRegistry.getEnforcing(...): 'RNGoogleSignin' could not be found` and `Cannot read property 'configure' of undefined`.
   - `expo-dev-client` was also not yet installed in `apps/phlebo-app/package.json` for `eas.json`'s `development` profile (`"developmentClient": true`).

2. **Empty `oauth_client` in `google-services.json` (No SHA-1 Registered in Firebase)**:
   - `firebase-tools apps:android:sha:list` returned **`No SHA certificate hashes found`** for `1:125622512041:android:5b37da8831aecea14cbcb8`.
   - `apps/phlebo-app/google-services.json` had `"oauth_client": []`, so native Android builds failed with `DEVELOPER_ERROR` (code `10`).

3. **Missing `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`**:
   - `nativeGoogleAuth.ts` relied on `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, which was unset (`""`), preventing `GoogleSignin.configure({ webClientId })` from requesting an `idToken` for `GoogleAuthProvider.credential(idToken)`.

4. **Browser Fallback Policy**:
   - A temporary `expo-web-browser` OAuth bridge fallback was present in `nativeGoogleAuth.ts`; per strict native Android policy, native Google Sign-In must NOT open Chrome / Custom Tab / external browser.

---

## 2. Existing Backend & Role Validation Audit (`PhleboAuthGate.tsx` + `directory.ts`)
- `PhleboAuthGate.tsx` (`verifyFirebaseUserRole`) authenticates via `signInWithCredential(auth, GoogleAuthProvider.credential(idToken))` and posts the Firebase ID token to `POST /api/v1/auth/verify-session` (`requiredRole: 'PHLEBOTOMIST'`, `clientType: 'MOBILE'`).
- Backend verifies Firebase ID token, matches existing Phlebo profile, checks `isActive` and `PHLEBOTOMIST` role, and rejects `ROLE_MISMATCH`, `ACCOUNT_SUSPENDED`, or `USER_NOT_PROVISIONED` without creating duplicate Phlebo profiles or user records.
