# Android Production Release Report — LabSetu Phlebo

- **Date**: 2026-12-04
- **App Name**: `LabSetu Partner` (Store Listing: `LabSetu Phlebo`)
- **Package Name (`applicationId`)**: `com.diagnostic.phleboapp`
- **Version Name**: `1.0.1`
- **Version Code**: `2` (EAS `production` profile uses `autoIncrement: true` -> `3` on new AAB build)
- **Expo SDK / React Native**: `~58.0.24` / `0.88.1`
- **Firebase Project**: `labsetu-diagnostics` (`google-services.json` verified for `com.diagnostic.phleboapp`)
- **Production API Endpoint**: `https://us-central1-labsetu-diagnostics.cloudfunctions.net/api/api/v1`

## Audit Summary
1. **Release Configuration**:
   - No `localhost`, `127.0.0.1`, `10.0.2.2`, or mock Firebase mode in production code.
   - `RAZORPAY_KEY_SECRET` is not prefixed with `EXPO_PUBLIC_` and is not referenced anywhere in `apps/phlebo-app`.
   - Store icon generated at `apps/phlebo-app/store-assets/icon-512x512.png` (512×512 PNG).
   - Privacy Policy URL `https://labsetu-diagnostics.web.app/privacy-policy` verified live (`HTTP 200`).
2. **Latest OTA Update Published (`production` channel)**:
   - Update Group ID: `f0026d1a-b22b-47a3-b8a7-731a0fa7b49d` (Commit `93a7546`)
   - Includes 34 authentic Indian bank logos + neutral fallback, dynamic Phlebo wallet sync, `PlusJakartaSans` typography, keyboard-safe Withdraw modal with max-balance validation, and UPI QR preview/badge fixes.
3. **Production AAB Build (`eas build --platform android --profile production`)**:
   - **Build ID**: `2df6c5ee-93fe-4fee-a9e1-637af3511c07`
   - **Version Code**: `3` (auto-incremented from `2`)
   - **Signing**: Existing remote EAS Android keystore (`arPAYdyNcl`)
   - **Build Logs & Artifact Link**: `https://expo.dev/accounts/vikas775898/projects/labsetu-phlebo/builds/2df6c5ee-93fe-4fee-a9e1-637af3511c07`
4. **Physical Device Testing (`adb devices`)**:
   - **Not Executed in This Session**: `adb devices` reported 0 attached Android devices on this workstation, so physical device QA and live device screenshot capture remain pending before final Indus Appstore submission.
