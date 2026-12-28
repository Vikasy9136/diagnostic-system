import { NextFunction, Request, Response, Router } from 'express';
import {
  type BrandingAuditLogEntry,
  DEFAULT_BRANDING_TIMEZONE,
  DEFAULT_SEASONAL_BRANDING_DOC,
  FESTIVAL_BUNDLED_CATALOG,
  type FestivalBrandingConfig,
  findOverlappingFestivals,
  resolveActiveFestivalBranding,
  type SeasonalBrandingDocument,
  UserRole,
  validateFestivalSchedule,
} from '@diagnostic/shared';
import { initializeFirebase } from '../config/firebase';
import { AppError } from '../middleware/errorHandler';
import { requireAuth, requireRoles } from '../middleware/auth';
import {
  AuthenticatedRequest,
  getRequestClientMeta,
  recordAuditLog,
  requirePermissions,
} from '../middleware/rbac';

export const brandingRouter = Router();

const SETTINGS_DOC_PATH = 'settings';
const SETTINGS_DOC_ID = 'seasonalBranding';
const AUDIT_COLLECTION = 'brandingAuditLogs';
let mockBrandingDoc: SeasonalBrandingDocument = { ...DEFAULT_SEASONAL_BRANDING_DOC };
const mockAuditLogs: BrandingAuditLogEntry[] = [];

async function readSeasonalBrandingDoc(): Promise<SeasonalBrandingDocument> {
  const { db } = initializeFirebase();
  if (!db) {
    return mockBrandingDoc;
  }
  const snap = await db.collection(SETTINGS_DOC_PATH).doc(SETTINGS_DOC_ID).get();
  if (!snap.exists) {
    return { ...DEFAULT_SEASONAL_BRANDING_DOC };
  }
  const data = snap.data() as Partial<SeasonalBrandingDocument>;
  return {
    version: typeof data.version === 'number' ? data.version : 1,
    forceDefaultBranding: Boolean(data.forceDefaultBranding),
    manualOverrideFestivalId: data.manualOverrideFestivalId ?? null,
    festivals: Array.isArray(data.festivals) ? data.festivals : [],
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : 'system',
  };
}

function sanitizeFestivalItem(raw: Partial<FestivalBrandingConfig>, actorEmail: string): FestivalBrandingConfig {
  const key = raw.festivalKey && FESTIVAL_BUNDLED_CATALOG[raw.festivalKey] ? raw.festivalKey : 'default';
  const catalog = FESTIVAL_BUNDLED_CATALOG[key];
  const item: FestivalBrandingConfig = {
    id: String(raw.id || `${key}_${Date.now()}`).trim(),
    festivalKey: key,
    festivalName: String(raw.festivalName || catalog.label).trim().slice(0, 80),
    iconAssetUrl: raw.iconAssetUrl ? String(raw.iconAssetUrl).trim() : undefined,
    previewImageUrl: raw.previewImageUrl ? String(raw.previewImageUrl).trim() : undefined,
    startDate: String(raw.startDate || '').trim(),
    startTime: String(raw.startTime || '00:00').trim(),
    endDate: String(raw.endDate || '').trim(),
    endTime: String(raw.endTime || '23:59').trim(),
    timezone: String(raw.timezone || DEFAULT_BRANDING_TIMEZONE).trim() || DEFAULT_BRANDING_TIMEZONE,
    isActive: raw.isActive !== false,
    priority: Number.isFinite(Number(raw.priority)) ? Number(raw.priority) : 10,
    description: String(raw.description || catalog.defaultDescription).trim().slice(0, 300),
    enableSplashBranding: Boolean(raw.enableSplashBranding),
    createdBy: String(raw.createdBy || actorEmail).trim(),
    updatedAt: new Date().toISOString(),
  };

  if (item.iconAssetUrl && !/^https:\/\/.+/i.test(item.iconAssetUrl) && !item.iconAssetUrl.startsWith('/')) {
    throw new AppError('Custom iconAssetUrl must be a valid HTTPS URL or relative asset path.', 400, 'INVALID_ICON_URL');
  }

  const check = validateFestivalSchedule(item);
  if (!check.valid) {
    throw new AppError(check.error || 'Invalid festival schedule.', 400, 'INVALID_FESTIVAL_SCHEDULE');
  }
  return item;
}

/**
 * Public endpoint used by Web portals and Phlebo app to fetch the active seasonal branding.
 */
brandingRouter.get('/active', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const doc = await readSeasonalBrandingDoc();
    const resolved = resolveActiveFestivalBranding(doc, Date.now());
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json({
      success: true,
      serverTimeIso: new Date().toISOString(),
      config: doc,
      resolved,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Admin-only endpoints below.
 */
brandingRouter.get(
  '/admin',
  requireAuth,
  requireRoles(UserRole.ADMIN),
  requirePermissions('MANAGE_SETTINGS'),
  async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { db } = initializeFirebase();
      const doc = await readSeasonalBrandingDoc();
      const resolved = resolveActiveFestivalBranding(doc, Date.now());
      if (!db) {
        res.json({ success: true, config: doc, resolved, auditLogs: mockAuditLogs.slice(0, 40) });
        return;
      }
      const auditSnap = await db
        .collection(AUDIT_COLLECTION)
        .orderBy('timestamp', 'desc')
        .limit(40)
        .get();
      const auditLogs = auditSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BrandingAuditLogEntry, 'id'>) }));
      res.json({ success: true, config: doc, resolved, auditLogs });
    } catch (err) {
      next(err);
    }
  }
);

brandingRouter.put(
  '/admin',
  requireAuth,
  requireRoles(UserRole.ADMIN),
  requirePermissions('MANAGE_SETTINGS'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const actorEmail = req.user?.email || 'admin@labsetu.com';
      const body = req.body as Partial<SeasonalBrandingDocument> & { auditSummary?: string; auditAction?: BrandingAuditLogEntry['action']; targetFestivalId?: string };
      const existing = await readSeasonalBrandingDoc();

      const sanitizedFestivals = Array.isArray(body.festivals)
        ? body.festivals.map((f) => sanitizeFestivalItem(f, actorEmail))
        : existing.festivals;

      const overlaps = sanitizedFestivals
        .filter((f) => f.isActive)
        .map((f) => ({
          festivalId: f.id,
          overlapsWith: findOverlappingFestivals(sanitizedFestivals, f).map((o) => o.id),
        }))
        .filter((x) => x.overlapsWith.length > 0);

      const nextDoc: SeasonalBrandingDocument = {
        version: (existing.version || 1) + 1,
        forceDefaultBranding: Boolean(body.forceDefaultBranding),
        manualOverrideFestivalId: body.manualOverrideFestivalId ?? null,
        festivals: sanitizedFestivals,
        updatedAt: new Date().toISOString(),
        updatedBy: actorEmail,
      };

      const { db } = initializeFirebase();
      const logId = `brand_audit_${Date.now()}`;
      const logEntry: BrandingAuditLogEntry = {
        id: logId,
        action: body.auditAction || 'UPDATE_FESTIVAL',
        festivalId: body.targetFestivalId,
        actorEmail,
        summary: body.auditSummary || `Updated seasonal branding configuration (v${nextDoc.version}).`,
        timestamp: new Date().toISOString(),
      };
      if (!db) {
        mockBrandingDoc = nextDoc;
        mockAuditLogs.unshift(logEntry);
      } else {
        await db.collection(SETTINGS_DOC_PATH).doc(SETTINGS_DOC_ID).set(nextDoc, { merge: false });
        await db.collection(AUDIT_COLLECTION).doc(logId).set(logEntry);
      }

      await recordAuditLog({
        actorUid: req.user?.uid,
        actorEmail,
        actorRole: req.user?.role || UserRole.ADMIN,
        action: 'UPDATE_SEASONAL_BRANDING',
        resourceType: 'settings',
        resourceId: SETTINGS_DOC_ID,
        summary: logEntry.summary,
        details: { version: nextDoc.version, overlapsCount: overlaps.length },
        ...getRequestClientMeta(req),
      });

      const resolved = resolveActiveFestivalBranding(nextDoc, Date.now());
      res.json({ success: true, config: nextDoc, resolved, overlaps });
    } catch (err) {
      next(err);
    }
  }
);

brandingRouter.post(
  '/admin/restore-default',
  requireAuth,
  requireRoles(UserRole.ADMIN),
  requirePermissions('MANAGE_SETTINGS'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const actorEmail = req.user?.email || 'admin@labsetu.com';
      const existing = await readSeasonalBrandingDoc();
      const nextDoc: SeasonalBrandingDocument = {
        ...existing,
        version: (existing.version || 1) + 1,
        forceDefaultBranding: true,
        manualOverrideFestivalId: null,
        updatedAt: new Date().toISOString(),
        updatedBy: actorEmail,
      };

      const { db } = initializeFirebase();
      const logId = `brand_audit_${Date.now()}`;
      const logEntry: BrandingAuditLogEntry = {
        id: logId,
        action: 'RESTORE_DEFAULT',
        actorEmail,
        summary: 'Manually restored default LabSetu branding.',
        timestamp: new Date().toISOString(),
      };
      if (!db) {
        mockBrandingDoc = nextDoc;
        mockAuditLogs.unshift(logEntry);
      } else {
        await db.collection(SETTINGS_DOC_PATH).doc(SETTINGS_DOC_ID).set(nextDoc, { merge: false });
        await db.collection(AUDIT_COLLECTION).doc(logId).set(logEntry);
      }

      const resolved = resolveActiveFestivalBranding(nextDoc, Date.now());
      res.json({ success: true, config: nextDoc, resolved });
    } catch (err) {
      next(err);
    }
  }
);

// ===========================================================================
// DYNAMIC PHLEBO APP RELEASE & LIVE OTA SYNC
// ===========================================================================

export interface PhleboAppReleaseConfig {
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

const PHLEBO_RELEASE_DOC_ID = 'phleboAppRelease';
const DEFAULT_EXPO_PROJECT_ID = 'e5bd37ce-6506-43ec-8199-3ca004bc234a';

const DEFAULT_PHLEBO_RELEASE: PhleboAppReleaseConfig = {
  appName: 'LabSetu Partner (Phlebo App)',
  packageName: 'com.diagnostic.phleboapp',
  appVersion: '1.0.1',
  versionCode: 5,
  buildId: '6ef32a5d-dbb6-48c7-ac7b-3eb5e4b82ea3',
  apkUrl: 'https://expo.dev/artifacts/eas/h_XaBUElh7-O4VWk_h7Glpuyofu4A3Gop93AFhMTVW8.apk',
  aabUrl: 'https://expo.dev/artifacts/eas/PGxmoJtoL_lbKv486wcNyhoIVd5WsNjtk9py2jKuU_E.aab',
  channel: 'production',
  expoProjectId: DEFAULT_EXPO_PROJECT_ID,
  developedBy: 'Vikas Yadav',
  releaseNotes:
    'Includes Wallet & Payouts, Barcode Scan, Handover OTP, and live OTA updates.',
  otaUpdateId: '01a2bb76-9f4a-72b1-b8b5-4710b0597575',
  otaCreatedAt: '2026-12-28T07:04:03.146Z',
  otaRuntimeVersion: '1.0.1',
  updatedAt: '2026-12-28T07:04:03.146Z',
  updatedBy: 'system',
};

let mockPhleboReleaseDoc: PhleboAppReleaseConfig = { ...DEFAULT_PHLEBO_RELEASE };

async function readPhleboReleaseDoc(): Promise<PhleboAppReleaseConfig> {
  const { db } = initializeFirebase();
  if (!db) {
    return { ...mockPhleboReleaseDoc };
  }
  const snap = await db.collection(SETTINGS_DOC_PATH).doc(PHLEBO_RELEASE_DOC_ID).get();
  if (!snap.exists) {
    return { ...DEFAULT_PHLEBO_RELEASE };
  }
  const data = snap.data() as Partial<PhleboAppReleaseConfig>;
  return {
    ...DEFAULT_PHLEBO_RELEASE,
    ...data,
    versionCode: Number.isFinite(Number(data.versionCode))
      ? Number(data.versionCode)
      : DEFAULT_PHLEBO_RELEASE.versionCode,
  };
}

async function fetchLiveExpoOtaManifest(
  expoProjectId: string,
  runtimeVersion: string,
  channel: string
): Promise<{ otaUpdateId?: string; otaCreatedAt?: string; otaRuntimeVersion?: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`https://u.expo.dev/${encodeURIComponent(expoProjectId)}`, {
      method: 'GET',
      headers: {
        'expo-platform': 'android',
        'expo-runtime-version': runtimeVersion,
        'expo-channel-name': channel,
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const rawText = await res.text();
    // Parse JSON manifest inside multipart/form-data or direct JSON response
    const jsonMatch = rawText.match(/\{[\s\S]*?"id"\s*:\s*"[^"]+"[\s\S]*?"createdAt"\s*:\s*"[^"]+"[\s\S]*?\}/);
    if (!jsonMatch) return null;
    // Extract top-level manifest fields safely
    const idMatch = rawText.match(/"id"\s*:\s*"([^"]+)"/);
    const createdAtMatch = rawText.match(/"createdAt"\s*:\s*"([^"]+)"/);
    const runtimeMatch = rawText.match(/"runtimeVersion"\s*:\s*"([^"]+)"/);
    if (!idMatch) return null;
    return {
      otaUpdateId: idMatch[1],
      otaCreatedAt: createdAtMatch?.[1],
      otaRuntimeVersion: runtimeMatch?.[1] || runtimeVersion,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Public endpoint returning the latest Phlebo APK download link + live Expo OTA update status.
 */
brandingRouter.get('/phlebo-app-release', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const baseDoc = await readPhleboReleaseDoc();
    const liveOta = await fetchLiveExpoOtaManifest(
      baseDoc.expoProjectId || DEFAULT_EXPO_PROJECT_ID,
      baseDoc.appVersion || '1.0.1',
      baseDoc.channel || 'production'
    );
    const release: PhleboAppReleaseConfig = {
      ...baseDoc,
      otaUpdateId: liveOta?.otaUpdateId || baseDoc.otaUpdateId,
      otaCreatedAt: liveOta?.otaCreatedAt || baseDoc.otaCreatedAt,
      otaRuntimeVersion: liveOta?.otaRuntimeVersion || baseDoc.otaRuntimeVersion || baseDoc.appVersion,
      otaLiveSynced: Boolean(liveOta?.otaUpdateId),
    };
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({ success: true, release });
  } catch (err) {
    next(err);
  }
});

/**
 * Admin endpoint to publish/update the latest Phlebo APK / AAB release link and metadata.
 */
brandingRouter.put(
  '/phlebo-app-release',
  requireAuth,
  requireRoles(UserRole.ADMIN),
  requirePermissions('MANAGE_SETTINGS'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const actorEmail = req.user?.email || 'admin@labsetu.com';
      const body = req.body as Partial<PhleboAppReleaseConfig>;
      const existing = await readPhleboReleaseDoc();

      const apkUrl = String(body.apkUrl ?? existing.apkUrl).trim();
      if (!/^https:\/\/.+/i.test(apkUrl)) {
        throw new AppError('APK URL must be a valid HTTPS URL.', 400, 'INVALID_APK_URL');
      }

      const aabUrl = body.aabUrl !== undefined ? String(body.aabUrl).trim() : existing.aabUrl;
      if (aabUrl && !/^https:\/\/.+/i.test(aabUrl)) {
        throw new AppError('AAB URL must be a valid HTTPS URL.', 400, 'INVALID_AAB_URL');
      }

      const nextDoc: PhleboAppReleaseConfig = {
        appName: String(body.appName || existing.appName).trim().slice(0, 80),
        packageName: String(body.packageName || existing.packageName).trim().slice(0, 80),
        appVersion: String(body.appVersion || existing.appVersion).trim().slice(0, 32),
        versionCode: Number.isFinite(Number(body.versionCode))
          ? Math.max(1, Math.round(Number(body.versionCode)))
          : existing.versionCode,
        buildId: String(body.buildId ?? existing.buildId).trim().slice(0, 80),
        apkUrl,
        aabUrl: aabUrl || undefined,
        channel: String(body.channel || existing.channel || 'production').trim().slice(0, 40),
        expoProjectId: String(body.expoProjectId || existing.expoProjectId || DEFAULT_EXPO_PROJECT_ID).trim(),
        developedBy: String(body.developedBy ?? existing.developedBy ?? 'Vikas Yadav').trim().slice(0, 80),
        releaseNotes: String(body.releaseNotes ?? existing.releaseNotes ?? '').trim().slice(0, 500),
        otaUpdateId: existing.otaUpdateId,
        otaCreatedAt: existing.otaCreatedAt,
        otaRuntimeVersion: existing.otaRuntimeVersion,
        updatedAt: new Date().toISOString(),
        updatedBy: actorEmail,
      };

      const { db } = initializeFirebase();
      if (!db) {
        mockPhleboReleaseDoc = nextDoc;
      } else {
        await db.collection(SETTINGS_DOC_PATH).doc(PHLEBO_RELEASE_DOC_ID).set(nextDoc, { merge: false });
      }

      await recordAuditLog({
        actorUid: req.user?.uid,
        actorEmail,
        actorRole: req.user?.role || UserRole.ADMIN,
        action: 'UPDATE_PHLEBO_APP_RELEASE',
        resourceType: 'settings',
        resourceId: PHLEBO_RELEASE_DOC_ID,
        summary: `Updated Phlebo App release to v${nextDoc.appVersion} (build ${nextDoc.versionCode})`,
        details: { appVersion: nextDoc.appVersion, versionCode: nextDoc.versionCode, buildId: nextDoc.buildId },
        ...getRequestClientMeta(req),
      });

      const liveOta = await fetchLiveExpoOtaManifest(
        nextDoc.expoProjectId,
        nextDoc.appVersion,
        nextDoc.channel
      );
      res.json({
        success: true,
        release: {
          ...nextDoc,
          otaUpdateId: liveOta?.otaUpdateId || nextDoc.otaUpdateId,
          otaCreatedAt: liveOta?.otaCreatedAt || nextDoc.otaCreatedAt,
          otaRuntimeVersion: liveOta?.otaRuntimeVersion || nextDoc.otaRuntimeVersion,
          otaLiveSynced: Boolean(liveOta?.otaUpdateId),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);
