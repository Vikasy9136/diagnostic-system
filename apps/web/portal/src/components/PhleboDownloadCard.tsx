import { useEffect, useState } from 'react';
import {
  FALLBACK_PHLEBO_RELEASE,
  fetchPhleboAppRelease,
  type PhleboAppReleaseInfo,
  updatePhleboAppRelease,
} from '../services/phleboReleaseService';

interface PhleboDownloadCardProps {
  canEdit?: boolean;
  compact?: boolean;
}

export function PhleboDownloadCard({ canEdit = false, compact = false }: PhleboDownloadCardProps) {
  const [release, setRelease] = useState<PhleboAppReleaseInfo>(FALLBACK_PHLEBO_RELEASE);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formApkUrl, setFormApkUrl] = useState(FALLBACK_PHLEBO_RELEASE.apkUrl);
  const [formAabUrl, setFormAabUrl] = useState(FALLBACK_PHLEBO_RELEASE.aabUrl || '');
  const [formVersion, setFormVersion] = useState(FALLBACK_PHLEBO_RELEASE.appVersion);
  const [formVersionCode, setFormVersionCode] = useState(String(FALLBACK_PHLEBO_RELEASE.versionCode));
  const [formBuildId, setFormBuildId] = useState(FALLBACK_PHLEBO_RELEASE.buildId);
  const [formDevelopedBy, setFormDevelopedBy] = useState(FALLBACK_PHLEBO_RELEASE.developedBy || 'Vikas Yadav');
  const [formNotes, setFormNotes] = useState(FALLBACK_PHLEBO_RELEASE.releaseNotes || '');

  async function loadRelease() {
    setLoading(true);
    try {
      const data = await fetchPhleboAppRelease();
      setRelease(data);
      setFormApkUrl(data.apkUrl);
      setFormAabUrl(data.aabUrl || '');
      setFormVersion(data.appVersion);
      setFormVersionCode(String(data.versionCode));
      setFormBuildId(data.buildId);
      setFormDevelopedBy(data.developedBy || 'Vikas Yadav');
      setFormNotes(data.releaseNotes || '');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRelease();
  }, []);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(release.apkUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Could not copy link automatically. Please copy from the Download button.');
    }
  }

  async function handleSaveRelease(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const updated = await updatePhleboAppRelease({
        apkUrl: formApkUrl.trim(),
        aabUrl: formAabUrl.trim() || undefined,
        appVersion: formVersion.trim(),
        versionCode: Number(formVersionCode) || release.versionCode,
        buildId: formBuildId.trim(),
        developedBy: formDevelopedBy.trim() || 'Vikas Yadav',
        releaseNotes: formNotes.trim(),
      });
      setRelease(updated);
      setShowEdit(false);
      setStatusMsg('Phlebo App download link updated for all portals.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update release info.');
    } finally {
      setSaving(false);
    }
  }

  const otaShort = release.otaUpdateId ? release.otaUpdateId.slice(0, 8) : '—';
  const otaDateLabel = release.otaCreatedAt
    ? new Date(release.otaCreatedAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Synced';

  return (
    <section
      style={{
        background: 'linear-gradient(135deg, #F0FDFA 0%, #FFFFFF 55%, #EFF6FF 100%)',
        border: '1px solid #99F6E4',
        borderRadius: '16px',
        padding: compact ? '16px 18px' : '20px 24px',
        marginBottom: '20px',
        boxShadow: '0 6px 20px rgba(15, 23, 42, 0.05)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', maxWidth: '720px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: '#0F766E',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.45rem',
              flexShrink: 0,
            }}
          >
            📱
          </div>
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
                Download Phlebo App (Android APK)
              </h3>
              <span
                style={{
                  background: '#CCFBF1',
                  color: '#0F766E',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '999px',
                }}
              >
                v{release.appVersion} • Build {release.versionCode}
              </span>
              <span
                style={{
                  background: release.otaLiveSynced ? '#DCFCE7' : '#F1F5F9',
                  color: release.otaLiveSynced ? '#166534' : '#475569',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '999px',
                }}
                title={`Channel: ${release.channel} | OTA ID: ${release.otaUpdateId || 'N/A'}`}
              >
                {release.otaLiveSynced ? '● Live OTA Synced' : '● OTA Channel'}: {otaShort} ({otaDateLabel})
              </span>
            </div>

            <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#475569', lineHeight: 1.5 }}>
              {release.releaseNotes || 'Official LabSetu Partner Android app for field phlebotomists.'}{' '}
              <span style={{ color: '#64748B' }}>
                Package: <code>{release.packageName}</code>
              </span>
              {' • '}
              <span style={{ color: '#0F766E', fontWeight: 700 }}>
                Developed by {release.developedBy || 'Vikas Yadav'}
              </span>
            </p>
            <p style={{ margin: '6px 0 0', fontSize: '0.77rem', color: '#92400E', lineHeight: 1.45 }}>
              <strong>Android Install Note:</strong> Because this direct EAS APK is outside Google Play Store,
              Google Play Protect may prompt during install — tap <strong>More details → Install anyway</strong>.
              Once installed, OTA updates apply automatically on app launch.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <a
            href={release.apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={`LabSetu-Phlebo-v${release.appVersion}-b${release.versionCode}.apk`}
            className="btn-primary"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            ⬇ Download Latest APK
          </a>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void handleCopyLink()}
          >
            {copied ? '✓ Link Copied' : '🔗 Copy APK Link'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void loadRelease()}
            disabled={loading}
            title="Refresh live OTA & APK release status"
          >
            {loading ? 'Syncing…' : '↻ Sync'}
          </button>
          {canEdit && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowEdit((prev) => !prev)}
            >
              {showEdit ? 'Close' : '⚙ Update APK Link'}
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div style={{ marginTop: '10px', fontSize: '0.82rem', color: '#166534', fontWeight: 600 }}>
          ✓ {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ marginTop: '10px', fontSize: '0.82rem', color: '#B91C1C', fontWeight: 600 }}>
          ⚠ {errorMsg}
        </div>
      )}

      {canEdit && showEdit && (
        <form
          onSubmit={(e) => void handleSaveRelease(e)}
          style={{
            marginTop: '16px',
            paddingTop: '16px',
            borderTop: '1px dashed #99F6E4',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#334155', gridColumn: '1 / -1' }}>
            Latest EAS APK URL (HTTPS)
            <input
              type="url"
              required
              value={formApkUrl}
              onChange={(e) => setFormApkUrl(e.target.value)}
              placeholder="https://expo.dev/artifacts/eas/..."
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#334155', gridColumn: '1 / -1' }}>
            Latest EAS AAB URL (Optional)
            <input
              type="url"
              value={formAabUrl}
              onChange={(e) => setFormAabUrl(e.target.value)}
              placeholder="https://expo.dev/artifacts/eas/..."
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
            App Version
            <input
              type="text"
              required
              value={formVersion}
              onChange={(e) => setFormVersion(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
            Version Code
            <input
              type="number"
              min={1}
              required
              value={formVersionCode}
              onChange={(e) => setFormVersionCode(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
            EAS Build ID
            <input
              type="text"
              value={formBuildId}
              onChange={(e) => setFormBuildId(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
            Developed By
            <input
              type="text"
              value={formDevelopedBy}
              onChange={(e) => setFormDevelopedBy(e.target.value)}
              placeholder="Vikas Yadav"
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', fontWeight: 600, color: '#334155', gridColumn: '1 / -1' }}>
            Release Notes
            <input
              type="text"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
            />
          </label>
          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setShowEdit(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save & Publish Link'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
