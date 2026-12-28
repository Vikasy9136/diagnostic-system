import { API_BASE_URL, auth } from '../firebase';

export interface PhleboAppReleaseInfo {
  appName: string;
  packageName: string;
  appVersion: string;
  versionCode: number;
  buildId: string;
  apkUrl: string;
  aabUrl?: string;
  channel: string;
  expoProjectId: string;
  developedBy?: string;
  releaseNotes?: string;
  otaUpdateId?: string;
  otaCreatedAt?: string;
  otaRuntimeVersion?: string;
  otaLiveSynced?: boolean;
  updatedAt: string;
  updatedBy: string;
}

export const FALLBACK_PHLEBO_RELEASE: PhleboAppReleaseInfo = {
  appName: 'LabSetu Partner (Phlebo App)',
  packageName: 'com.diagnostic.phleboapp',
  appVersion: '1.0.1',
  versionCode: 5,
  buildId: '6ef32a5d-dbb6-48c7-ac7b-3eb5e4b82ea3',
  apkUrl: 'https://expo.dev/artifacts/eas/h_XaBUElh7-O4VWk_h7Glpuyofu4A3Gop93AFhMTVW8.apk',
  aabUrl: 'https://expo.dev/artifacts/eas/PGxmoJtoL_lbKv486wcNyhoIVd5WsNjtk9py2jKuU_E.aab',
  channel: 'production',
  expoProjectId: 'e5bd37ce-6506-43ec-8199-3ca004bc234a',
  developedBy: 'Vikas Yadav',
  releaseNotes: 'Includes Wallet & Payouts, Barcode Scan, Handover OTP, and live OTA updates.',
  otaUpdateId: '01a2bb76-9f4a-72b1-b8b5-4710b0597575',
  otaCreatedAt: '2026-12-28T07:04:03.146Z',
  otaRuntimeVersion: '1.0.1',
  otaLiveSynced: false,
  updatedAt: '2026-12-28T07:04:03.146Z',
  updatedBy: 'system',
};

export async function fetchPhleboAppRelease(): Promise<PhleboAppReleaseInfo> {
  try {
    const res = await fetch(`${API_BASE_URL}/branding/phlebo-app-release`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return FALLBACK_PHLEBO_RELEASE;
    const json = (await res.json()) as { success?: boolean; release?: PhleboAppReleaseInfo };
    if (json?.success && json.release?.apkUrl) {
      return json.release;
    }
    return FALLBACK_PHLEBO_RELEASE;
  } catch {
    return FALLBACK_PHLEBO_RELEASE;
  }
}

export async function updatePhleboAppRelease(
  payload: Partial<
    Pick<
      PhleboAppReleaseInfo,
      'appName' | 'appVersion' | 'versionCode' | 'buildId' | 'apkUrl' | 'aabUrl' | 'channel' | 'developedBy' | 'releaseNotes'
    >
  >
): Promise<PhleboAppReleaseInfo> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Admin authentication required to update Phlebo App release.');
  }
  const token = await user.getIdToken();
  const res = await fetch(`${API_BASE_URL}/branding/phlebo-app-release`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const json = (await res.json()) as {
    success?: boolean;
    release?: PhleboAppReleaseInfo;
    error?: { message?: string };
    message?: string;
  };
  if (!res.ok || !json?.success || !json.release) {
    throw new Error(json?.error?.message || json?.message || 'Failed to update Phlebo App release.');
  }
  return json.release;
}
