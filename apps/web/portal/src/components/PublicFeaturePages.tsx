import { ROLE_LABELS, UserRole } from '@diagnostic/shared';
import { PhleboDownloadCard } from './PhleboDownloadCard';
import { PublicSiteLayout } from './PublicSiteLayout';

export const WEB_ROLE_CARDS: {
  role: UserRole;
  icon: string;
  accentBg: string;
  accentColor: string;
  summary: string;
  features: string[];
}[] = [
  {
    role: UserRole.SMALL_LAB,
    icon: '🏥',
    accentBg: '#CCFBF1',
    accentColor: '#0F766E',
    summary:
      'For diagnostic collection centers booking pickups, adding patients, and downloading reports.',
    features: [
      'Register patients & search tests with live B2B pricing',
      'Book sample pickups with tube barcodes & handover OTP',
      'Pay online & download signed PDF reports automatically',
    ],
  },
  {
    role: UserRole.LARGE_LAB,
    icon: '🔬',
    accentBg: '#DBEAFE',
    accentColor: '#1D4ED8',
    summary:
      'For reference testing labs receiving samples, verifying condition, and uploading reports.',
    features: [
      'Review incoming pickups & verify sample handover OTP',
      'Manage B2B test prices, TAT SLAs & test departments',
      'Upload final PDF reports & track payout settlements',
    ],
  },
  {
    role: UserRole.ADMIN,
    icon: '🛡️',
    accentBg: '#EDE9FE',
    accentColor: '#6D28D9',
    summary:
      'For LabSetu administrators managing labs, field phlebotomists, service zones, and payouts.',
    features: [
      'Monitor cold-chain temperatures & delivery SLA timers',
      'Add & manage labs, field phlebotomists & admin team',
      'Configure service fees, zones & weekly payouts',
    ],
  },
];

function Breadcrumb({
  onNavigate,
  parentLabel,
  parentHref,
  currentLabel,
}: {
  onNavigate: (path: string) => void;
  parentLabel?: string;
  parentHref?: string;
  currentLabel: string;
}) {
  const link = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#64748B', marginBottom: '16px', flexWrap: 'wrap' }}>
      <a href="/" onClick={(e) => link(e, '/')} style={{ color: '#0D9488', fontWeight: 600, textDecoration: 'none' }}>
        Home
      </a>
      <span>/</span>
      {parentLabel && parentHref && (
        <>
          <a href={parentHref} onClick={(e) => link(e, parentHref)} style={{ color: '#0D9488', fontWeight: 600, textDecoration: 'none' }}>
            {parentLabel}
          </a>
          <span>/</span>
        </>
      )}
      <span style={{ color: '#0F172A', fontWeight: 700 }}>{currentLabel}</span>
    </div>
  );
}

export function PartnerPortalsPage({
  onNavigate,
  focusPhlebo = false,
}: {
  onNavigate: (path: string) => void;
  focusPhlebo?: boolean;
}) {
  const link = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <PublicSiteLayout activePath={focusPhlebo ? '/partner-portals/phlebo-app' : '/partner-portals'} onNavigate={onNavigate}>
      <section className="landing-section">
        <Breadcrumb
          onNavigate={onNavigate}
          parentLabel={focusPhlebo ? 'Partner Portals' : undefined}
          parentHref={focusPhlebo ? '/partner-portals' : undefined}
          currentLabel={focusPhlebo ? 'Field Phlebotomist App' : 'Partner Portals'}
        />

        <div className="landing-section-head">
          <h2>{focusPhlebo ? 'Field Phlebotomist Mobile App' : 'Choose Your Workspace Portal'}</h2>
          <p>
            {focusPhlebo
              ? 'Download the official LabSetu Partner Android app for field phlebotomists. Accounts are provisioned by Platform Admin and sign in exclusively on mobile.'
              : 'Every account is added by our Platform Admin and opens only its matching dashboard. Signing into another role portal is automatically blocked.'}
          </p>
        </div>

        <div
          style={{
            marginBottom: '28px',
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: '14px',
            padding: '20px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '1.6rem' }}>🏍️</span>
            <div>
              <div style={{ fontWeight: 700, color: '#92400E', fontSize: '0.98rem' }}>
                Field Phlebotomist Login Is on the LabSetu Mobile App
              </div>
              <div style={{ fontSize: '0.85rem', color: '#B45309', marginTop: '4px', maxWidth: '720px', lineHeight: 1.5 }}>
                For safety and live GPS sample tracking, phlebotomists sign in exclusively using the
                LabSetu Partner Android App (barcode scanning, 2°C–8°C cold-box logging, handover OTP,
                and instant Wallet &amp; Payout tracking).
              </div>
            </div>
          </div>
          <span
            style={{
              background: '#FEF3C7',
              color: '#92400E',
              fontWeight: 700,
              fontSize: '0.78rem',
              padding: '6px 12px',
              borderRadius: '999px',
              border: '1px solid #FCD34D',
            }}
          >
            Mobile App Exclusive
          </span>
        </div>

        {focusPhlebo ? (
          <>
            <PhleboDownloadCard />

            <div className="role-portal-grid" style={{ marginTop: '12px' }}>
              {[
                {
                  icon: '📍',
                  title: 'Live Pickup Dispatch & GPS',
                  desc: 'Accept nearby collection requests, view route distance, and navigate to partner collection centers.',
                },
                {
                  icon: '📷',
                  title: 'Barcode Scan & Sample Proof',
                  desc: 'Scan tube barcodes with native camera verification, record 2°C–8°C cold-box temperature, and complete Handover OTP.',
                },
                {
                  icon: '💰',
                  title: 'Wallet, Payouts & Banking',
                  desc: 'Track trip earnings in real time, manage verified Bank Account / UPI ID, and submit withdrawal requests.',
                },
              ].map((item) => (
                <div key={item.title} className="role-portal-card">
                  <div
                    className="role-portal-badge"
                    style={{ background: '#F0FDFA', color: '#0F766E' }}
                  >
                    {item.icon}
                  </div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.55 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '24px' }}>
              <a
                href="/partner-portals"
                className="btn-secondary"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                onClick={(e) => link(e, '/partner-portals')}
              >
                ← View All Web Partner Portals
              </a>
            </div>
          </>
        ) : (
          <div className="role-portal-grid">
            {WEB_ROLE_CARDS.map((card) => {
              const loginHref = `/login?role=${card.role}`;
              return (
                <div key={card.role} className="role-portal-card">
                  <div
                    className="role-portal-badge"
                    style={{ background: card.accentBg, color: card.accentColor }}
                  >
                    {card.icon}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#0F172A' }}>
                      {ROLE_LABELS[card.role]}
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: '#64748B', marginTop: '6px', lineHeight: 1.5 }}>
                      {card.summary}
                    </p>
                  </div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                    {card.features.map((feat) => (
                      <li key={feat} style={{ fontSize: '0.8rem', color: '#334155', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                        <span style={{ color: '#0D9488', fontWeight: 800 }}>✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <a
                    href={loginHref}
                    className="btn-primary btn-full"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    onClick={(e) => link(e, loginHref)}
                  >
                    Sign In to {ROLE_LABELS[card.role]} →
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </PublicSiteLayout>
  );
}

export function HowItWorksPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const link = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <PublicSiteLayout activePath="/how-it-works" onNavigate={onNavigate}>
      <section className="landing-section">
        <Breadcrumb onNavigate={onNavigate} currentLabel="How It Works" />
        <div className="landing-section-head">
          <h2>Live End-to-End Sample Journey</h2>
          <p>
            From sample pickup booking to verified patient report delivery, every update appears
            instantly across all connected partner screens.
          </p>
        </div>

        <div className="workflow-grid-4">
          <div className="workflow-step-card">
            <span className="workflow-step-num">STEP 01 • COLLECTION CENTER</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '8px' }}>
              Pickup Booking &amp; Tube Barcode
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.55 }}>
              Collection centers register patients, choose tests from live price lists, and
              book a sample pickup with a 5-digit handover code.
            </p>
          </div>

          <div className="workflow-step-card">
            <span className="workflow-step-num">STEP 02 • MOBILE APP ONLY</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '8px' }}>
              Cold-Box Collection &amp; Drop
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.55 }}>
              Field phlebotomists use the LabSetu Mobile App to claim pickups, verify tube codes,
              record box temperatures (2°C–8°C), and confirm lab handover.
            </p>
          </div>

          <div className="workflow-step-card">
            <span className="workflow-step-num">STEP 03 • REFERENCE LAB</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '8px' }}>
              Sample Check &amp; PDF Report
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.55 }}>
              Reference labs check incoming sample condition, process tests across departments,
              and upload signed PDF reports for the collection lab.
            </p>
          </div>

          <div className="workflow-step-card">
            <span className="workflow-step-num">STEP 04 • ADMIN TEAM</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '8px' }}>
              Live Monitoring &amp; Settlements
            </h3>
            <p style={{ fontSize: '0.84rem', color: '#64748B', lineHeight: 1.55 }}>
              Platform Admin monitors temperature safety, manages registered partners and users,
              sets service fees, and settles partner payouts.
            </p>
          </div>
        </div>

        <div style={{ marginTop: '28px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <a
            href="/partner-portals"
            className="btn-primary"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            onClick={(e) => link(e, '/partner-portals')}
          >
            Choose Your Portal →
          </a>
          <a
            href="/security"
            className="btn-secondary"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            onClick={(e) => link(e, '/security')}
          >
            Read Account Security →
          </a>
        </div>
      </section>
    </PublicSiteLayout>
  );
}

export function SecurityPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const link = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <PublicSiteLayout activePath="/security" onNavigate={onNavigate}>
      <section className="landing-section">
        <Breadcrumb onNavigate={onNavigate} currentLabel="Account Security" />
        <div
          style={{
            background: '#062226',
            color: '#FFFFFF',
            borderRadius: '20px',
            padding: '36px 32px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px',
            alignItems: 'center',
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#5EEAD4', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Protected Role Access
            </span>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: '8px', marginBottom: '12px' }}>
              Every Account Opens Only Its Own Dashboard
            </h2>
            <p style={{ fontSize: '0.92rem', color: '#CBD5E1', lineHeight: 1.65 }}>
              Even if someone selects Admin or Reference Lab on the sign-in screen, their account
              is checked against the Admin-approved directory before opening any dashboard.
              Unregistered emails or mismatched roles are immediately signed out.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
            <div style={{ background: 'rgba(255,255,255,0.08)', padding: '14px 16px', borderRadius: '12px', width: '100%' }}>
              <div style={{ fontSize: '0.75rem', color: '#99F6E4', fontWeight: 700 }}>
                ADMIN &amp; PARTNER ACCESS
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '4px' }}>
                Authorized Admin Accounts Only
              </div>
              <div style={{ fontSize: '0.76rem', color: '#CBD5E1', marginTop: '2px' }}>
                Supports Google, Password &amp; Email OTP Sign-In
              </div>
            </div>
            <a
              href={`/login?role=${UserRole.ADMIN}`}
              className="btn-hero-primary"
              style={{ width: '100%', justifyContent: 'center', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              onClick={(e) => link(e, `/login?role=${UserRole.ADMIN}`)}
            >
              Sign In to Admin Portal →
            </a>
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
}
