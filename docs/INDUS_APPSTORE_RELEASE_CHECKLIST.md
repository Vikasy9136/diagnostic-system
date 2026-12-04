# Indus / PhonePe Appstore Release Checklist — LabSetu Phlebo

## 1. App Identity & Signing
- [x] **Package Name (`applicationId`)**: `com.diagnostic.phleboapp` (preserved existing production package identity)
- [x] **Display Name**: `LabSetu Partner` (Store Listing Title: `LabSetu Phlebo`)
- [x] **Version Name / Code**: `1.0.1` / `versionCode` `2` (or `autoIncrement` to `3` on EAS `production` AAB build)
- [x] **Signing Keystore**: Preserved existing remote EAS Android keystore (`arPAYdyNcl`); no new keystore generated, no secrets committed to Git.
- [x] **Upload Format**: Signed `.aab` (Android App Bundle) via `eas build --platform android --profile production` (Indus Appstore supports AAB, APK, and APKS; AAB is preferred).

## 2. Technical & Architecture Compliance
- [x] **Expo SDK / React Native**: Expo `~58.0.24`, React Native `0.88.1`
- [x] **Target SDK**: Managed by Expo SDK 58 (`targetSdkVersion >= 35`, exceeding Indus Appstore minimum `API 30+`)
- [x] **CPU Architectures**: 32-bit & 64-bit (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`) via React Native / Expo Gradle defaults
- [x] **Production Backend & Firebase**:
  - `EXPO_PUBLIC_FIREBASE_PROJECT_ID=labsetu-diagnostics` (`google-services.json` matched to `com.diagnostic.phleboapp`)
  - `EXPO_PUBLIC_API_URL=https://us-central1-labsetu-diagnostics.cloudfunctions.net/api/api/v1`
  - No `localhost`, `127.0.0.1`, or mock Firebase mode in release bundle
  - `RAZORPAY_KEY_SECRET` not referenced in `apps/phlebo-app` client source and not prefixed with `EXPO_PUBLIC_`

## 3. Store Listing & Legal Assets
- [x] **Square App Icon**: `apps/phlebo-app/store-assets/icon-512x512.png` (512×512 PNG, < 1 MB)
- [x] **Privacy Policy URL**: `https://labsetu-diagnostics.web.app/privacy-policy` (verified HTTP `200`)
- [x] **Support Email**: `support@labsetu.com` (present in `LegalDocumentScreen.tsx`)
- [ ] **Actual Device Screenshots (Manual / Device Capture Required)**: Capture 4–6 real production screenshots on a physical Android device (Dashboard, Pickup & Barcode Scan, Handover OTP, Reports & Payouts, My Wallet & Payouts, Banking & Payout Settings).
- [ ] **Physical Device End-to-End QA**: Execute Phase 6 checklist on a physical Android device (`adb devices` currently shows no attached device).

## 4. Wallet / PPI & Category Compliance
- **PPI Licence Assessment**: **NOT REQUIRED** (subject to Indus Appstore legal review confirmation).
  - `My Wallet & Payouts` is strictly an **internal trip-earnings & payout settlement ledger** for registered LabSetu Phlebotomists.
  - Phlebos **cannot** load money, make P2P transfers, or pay third-party merchants.
  - Earned courier fees are withdrawn solely to the Phlebo's own verified Bank Account or UPI ID, settled by LabSetu Finance Admins.
- **Recommended Store Category**: **Business** (or **Medical / Health & Fitness** logistics companion — confirm final category in Indus Developer Console).

## 5. Pre-Submission Gate
- [ ] Download & verify signed `.aab` / `.apk` from EAS Build
- [ ] Install & test on physical Android device(s)
- [ ] Confirm `support@labsetu.com` inbox is actively monitored & add organization phone/address if required by Indus Developer Console
- [ ] Submit in Indus Appstore Developer Console **only after explicit user approval**
