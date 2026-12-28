import { NextFunction, Request, Response, Router } from 'express';
import { AppError, db } from './firebaseAdmin';
import { type AuthenticatedRequest, requireAuth, requirePermissions, requireRoles } from './rbac';
import { UserRole } from './types';

const SETTINGS_DOC = db.collection('settings').doc('seasonalBranding');
const AUDIT_COL = db.collection('brandingAuditLogs');

function parseIstEpoch(dateStr: string, timeStr = '00:00'): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return Date.UTC(y, m - 1, d, hh, mm, 0, 0) - 330 * 60 * 1000;
}

export function createBrandingRouter(): Router {
  const router = Router();

  router.get('/active', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const snap = await SETTINGS_DOC.get();
      const data = snap.exists ? snap.data() || {} : {};
      const festivals = Array.isArray(data.festivals) ? data.festivals : [];
      const nowMs = Date.now();
      let activeFestival: Record<string, unknown> | null = null;
      if (!data.forceDefaultBranding) {
        if (data.manualOverrideFestivalId) {
          activeFestival =
            festivals.find((f: Record<string, unknown>) => f.id === data.manualOverrideFestivalId && f.isActive) || null;
        }
        if (!activeFestival) {
          const matching = festivals.filter((f: Record<string, unknown>) => {
            if (!f.isActive) return false;
            const s = parseIstEpoch(String(f.startDate || ''), String(f.startTime || '00:00'));
            const e = parseIstEpoch(String(f.endDate || ''), String(f.endTime || '23:59'));
            return s !== null && e !== null && s <= nowMs && nowMs <= e;
          });
          matching.sort((a: Record<string, unknown>, b: Record<string, unknown>) => Number(b.priority || 0) - Number(a.priority || 0));
          activeFestival = matching[0] || null;
        }
      }
      const key = activeFestival ? String(activeFestival.festivalKey || 'default') : 'default';
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      res.json({
        success: true,
        serverTimeIso: new Date().toISOString(),
        config: {
          version: Number(data.version || 1),
          forceDefaultBranding: Boolean(data.forceDefaultBranding),
          manualOverrideFestivalId: data.manualOverrideFestivalId ?? null,
          festivals,
          updatedAt: data.updatedAt || new Date(0).toISOString(),
          updatedBy: data.updatedBy || 'system',
        },
        resolved: {
          status: activeFestival ? 'ACTIVE_FESTIVAL' : 'DEFAULT',
          activeFestival,
          resolvedIconKey: key,
          androidAliasKey: key === 'custom' ? 'default' : key,
          webFaviconPath:
            key === 'default'
              ? '/favicon-32x32.png'
              : key === 'custom' && activeFestival?.iconAssetUrl
                ? String(activeFestival.iconAssetUrl)
                : `/festivals/${key}/favicon-32x32.png`,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/admin',
    requireAuth,
    requireRoles(UserRole.ADMIN),
    requirePermissions('MANAGE_SETTINGS'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const actorEmail = req.user?.email || 'admin@labsetu.com';
        const snap = await SETTINGS_DOC.get();
        const prev = snap.exists ? snap.data() || {} : {};
        const body = req.body || {};
        if (Array.isArray(body.festivals)) {
          for (const f of body.festivals) {
            const s = parseIstEpoch(String(f.startDate || ''), String(f.startTime || '00:00'));
            const e = parseIstEpoch(String(f.endDate || ''), String(f.endTime || '23:59'));
            if (s === null || e === null || e <= s) {
              throw new AppError(`Invalid schedule for ${f.festivalName || f.id}`, 400, 'INVALID_FESTIVAL_SCHEDULE');
            }
          }
        }
        const nextDoc = {
          version: Number(prev.version || 1) + 1,
          forceDefaultBranding: Boolean(body.forceDefaultBranding),
          manualOverrideFestivalId: body.manualOverrideFestivalId ?? null,
          festivals: Array.isArray(body.festivals) ? body.festivals : prev.festivals || [],
          updatedAt: new Date().toISOString(),
          updatedBy: actorEmail,
        };
        await SETTINGS_DOC.set(nextDoc, { merge: false });
        const logId = `brand_audit_${Date.now()}`;
        await AUDIT_COL.doc(logId).set({
          id: logId,
          action: body.auditAction || 'UPDATE_FESTIVAL',
          festivalId: body.targetFestivalId || null,
          actorEmail,
          summary: body.auditSummary || `Updated seasonal branding (v${nextDoc.version}).`,
          timestamp: new Date().toISOString(),
        });
        res.json({ success: true, config: nextDoc });
      } catch (err) {
        next(err);
      }
    }
  );

  const PHLEBO_RELEASE_DOC = db.collection('settings').doc('phleboAppRelease');
  const DEFAULT_EXPO_PROJECT_ID = 'e5bd37ce-6506-43ec-8199-3ca004bc234a';
  const DEFAULT_PHLEBO_RELEASE = {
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
    releaseNotes: 'Includes Wallet & Payouts, Barcode Scan, Handover OTP, and live OTA updates.',
    otaUpdateId: '01a2bb76-9f4a-72b1-b8b5-4710b0597575',
    otaCreatedAt: '2026-12-28T07:04:03.146Z',
    otaRuntimeVersion: '1.0.1',
    updatedAt: '2026-12-28T07:04:03.146Z',
    updatedBy: 'system',
  };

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

  router.get('/phlebo-app-release', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const snap = await PHLEBO_RELEASE_DOC.get();
      const data = snap.exists ? snap.data() || {} : {};
      const baseDoc = {
        ...DEFAULT_PHLEBO_RELEASE,
        ...data,
        versionCode: Number.isFinite(Number(data.versionCode))
          ? Number(data.versionCode)
          : DEFAULT_PHLEBO_RELEASE.versionCode,
      };
      const liveOta = await fetchLiveExpoOtaManifest(
        String(baseDoc.expoProjectId || DEFAULT_EXPO_PROJECT_ID),
        String(baseDoc.appVersion || '1.0.1'),
        String(baseDoc.channel || 'production')
      );
      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      res.json({
        success: true,
        release: {
          ...baseDoc,
          otaUpdateId: liveOta?.otaUpdateId || baseDoc.otaUpdateId,
          otaCreatedAt: liveOta?.otaCreatedAt || baseDoc.otaCreatedAt,
          otaRuntimeVersion: liveOta?.otaRuntimeVersion || baseDoc.otaRuntimeVersion || baseDoc.appVersion,
          otaLiveSynced: Boolean(liveOta?.otaUpdateId),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/phlebo-app-release',
    requireAuth,
    requireRoles(UserRole.ADMIN),
    requirePermissions('MANAGE_SETTINGS'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const actorEmail = req.user?.email || 'admin@labsetu.com';
        const snap = await PHLEBO_RELEASE_DOC.get();
        const prev = snap.exists ? { ...DEFAULT_PHLEBO_RELEASE, ...(snap.data() || {}) } : { ...DEFAULT_PHLEBO_RELEASE };
        const body = (req.body || {}) as Record<string, unknown>;

        const apkUrl = String(body.apkUrl ?? prev.apkUrl).trim();
        if (!/^https:\/\/.+/i.test(apkUrl)) {
          throw new AppError('APK URL must be a valid HTTPS URL.', 400, 'INVALID_APK_URL');
        }
        const aabUrl = body.aabUrl !== undefined ? String(body.aabUrl || '').trim() : prev.aabUrl;
        if (aabUrl && !/^https:\/\/.+/i.test(aabUrl)) {
          throw new AppError('AAB URL must be a valid HTTPS URL.', 400, 'INVALID_AAB_URL');
        }

        const nextDoc = {
          appName: String(body.appName || prev.appName).trim().slice(0, 80),
          packageName: String(body.packageName || prev.packageName).trim().slice(0, 80),
          appVersion: String(body.appVersion || prev.appVersion).trim().slice(0, 32),
          versionCode: Number.isFinite(Number(body.versionCode))
            ? Math.max(1, Math.round(Number(body.versionCode)))
            : prev.versionCode,
          buildId: String(body.buildId ?? prev.buildId).trim().slice(0, 80),
          apkUrl,
          aabUrl: aabUrl || '',
          channel: String(body.channel || prev.channel || 'production').trim().slice(0, 40),
          expoProjectId: String(body.expoProjectId || prev.expoProjectId || DEFAULT_EXPO_PROJECT_ID).trim(),
          developedBy: String(body.developedBy ?? prev.developedBy ?? 'Vikas Yadav').trim().slice(0, 80),
          releaseNotes: String(body.releaseNotes ?? prev.releaseNotes ?? '').trim().slice(0, 500),
          otaUpdateId: prev.otaUpdateId,
          otaCreatedAt: prev.otaCreatedAt,
          otaRuntimeVersion: prev.otaRuntimeVersion,
          updatedAt: new Date().toISOString(),
          updatedBy: actorEmail,
        };

        await PHLEBO_RELEASE_DOC.set(nextDoc, { merge: false });
        const liveOta = await fetchLiveExpoOtaManifest(nextDoc.expoProjectId, nextDoc.appVersion, nextDoc.channel);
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

  return router;
}
