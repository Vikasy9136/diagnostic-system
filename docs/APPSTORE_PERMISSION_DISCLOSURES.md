# Appstore Permission & Data Disclosures — LabSetu Phlebo

## 1. Android Permissions (`app.json`)

| Permission | Feature Justification | Runtime / Opt-In Behaviour |
| :--- | :--- | :--- |
| `CAMERA` | Scan specimen vial barcodes and capture sample collection photo proof. | Requested at runtime when opening the barcode scanner or collection camera. |
| `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` | Locate nearby diagnostic sample pickups (1–5 km) and provide pickup/drop navigation. | Requested at runtime with user-facing rationale when going On Duty or viewing routes. |
| `ACCESS_BACKGROUND_LOCATION` / `FOREGROUND_SERVICE` / `FOREGROUND_SERVICE_LOCATION` | Share live rider location with collection centres and reference labs strictly while **On Duty** during active specimen custody. | Foreground service active only while On Duty; includes persistent notification. |
| `POST_NOTIFICATIONS` / `WAKE_LOCK` / `RECEIVE_BOOT_COMPLETED` | Deliver urgent sample pickup dispatches and payout status alerts. | Requested at runtime on Android 13+; urgent dispatch channel configured. |
| `SYSTEM_ALERT_WINDOW` | Optional floating dispatch radar overlay (`FloatingDispatchOverlay`) for quick access to incoming pickup alerts while navigating. | **Strictly opt-in** via Profile → Floating Dispatch Settings (`FloatingIconSettingsModal`) with explicit explanation before opening Android's "Display over other apps" settings. |

## 2. Data Collection & Security Practices
- **Identity & KYC**: Name, phone number, email, profile photo, and KYC documents (Aadhaar/PAN/Driving License) stored in Firebase Auth / Firestore / private Firebase Storage with role-based access rules.
- **Financial & Payout Data**: Bank account numbers, IFSC codes, UPI IDs, and private UPI QR codes are encrypted at rest with **AES-256-GCM** on the LabSetu Cloud Functions backend (`firebase/functions/src/bankPayouts.ts`).
- **Location Telemetry**: Collected only during active On Duty shifts and pickup/handover custody windows.
- **Third-Party SDKs**: Firebase Auth/Firestore/Storage, Google Sign-In (`@react-native-google-signin/google-signin`), Expo Updates, Google Maps.
- **No PPI / Consumer Payment Wallet**: `My Wallet & Payouts` tracks internal courier trip earnings payable by LabSetu to the registered Phlebo; no wallet top-up, P2P transfer, or third-party merchant checkout is offered to the Phlebo.
