import { ROLE_LABELS, UserRole } from '@diagnostic/shared';
import { ADMIN_LOGIN_EMAIL } from '../firebase';
import { WEB_ROLE_CARDS } from './PublicFeaturePages';
import { PublicSiteLayout } from './PublicSiteLayout';

interface LandingPageProps {
  onNavigate?: (path: string) => void;
  onGoToLogin: (role?: UserRole) => void;
  onGoToPrivacy?: () => void;
  onGoToTerms?: () => void;
}

export function LandingPage({
  onNavigate,
  onGoToLogin,
}: LandingPageProps) {
  const goTo = (path: string) => {
    if (onNavigate) {
      onNavigate(path);
      return;
    }
    const roleMatch = path.match(/role=([^&]+)/);
    if (roleMatch) {
      onGoToLogin(roleMatch[1] as UserRole);
    }
  };

  const handleSpaLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    goTo(href);
  };

  return (
    <PublicSiteLayout activePath="/" onNavigate={goTo}>
      {/* Hero Section */}
      <header className="landing-hero">
        <div className="landing-hero-inner">
          <div>
            <div className="landing-eyebrow">
              <span>●</span> Live Sample Pickup &amp; Lab Reporting Network
            </div>

            <h1 className="landing-h1">
              Connected Diagnostic Sample Pickups &amp; Cold-Chain Care
            </h1>

            <p className="landing-lead">
              Bring Collection Centers, Field Phlebotomists, Reference Testing Labs, and Admin
              Operations together on one simple, secure platform with live tracking and verified
              test reports.
            </p>

            <div className="landing-cta-row">
              <a
                href="/partner-portals"
                className="btn-hero-primary"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                onClick={(e) => handleSpaLink(e, '/partner-portals')}
              >
                Choose Your Portal &amp; Sign In →
              </a>
              <a
                href="/how-it-works"
                className="btn-hero-secondary"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                onClick={(e) => handleSpaLink(e, '/how-it-works')}
              >
                See How It Works
              </a>
            </div>

            <div className="landing-spec-strip">
              <div className="landing-spec-pill">
                <strong style={{ color: '#5EEAD4' }}>2°C – 8°C</strong> Temperature Control
              </div>
              <div className="landing-spec-pill">
                <strong style={{ color: '#5EEAD4' }}>45-Min</strong> Urgent Pickup Target
              </div>
              <div className="landing-spec-pill">
                <strong style={{ color: '#5EEAD4' }}>Google, Password &amp; OTP</strong> Sign-In
              </div>
              <div className="landing-spec-pill">
                <strong style={{ color: '#5EEAD4' }}>Role-Locked</strong> Private Dashboards
              </div>
            </div>
          </div>

          {/* Interactive Role Access Gateway */}
          <div className="landing-hero-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#FFFFFF' }}>
                Website Partner Portals
              </span>
              <span style={{ fontSize: '0.72rem', background: 'rgba(16, 185, 129, 0.2)', color: '#6EE7B7', padding: '4px 10px', borderRadius: '999px', fontWeight: 700 }}>
                Role Verified
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {WEB_ROLE_CARDS.map((card) => {
                const loginHref = `/login?role=${card.role}`;
                return (
                  <a
                    key={card.role}
                    href={loginHref}
                    onClick={(e) => handleSpaLink(e, loginHref)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      textDecoration: 'none',
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '1.35rem' }}>{card.icon}</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                          {ROLE_LABELS[card.role]}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#CBD5E1' }}>
                          Sign in with Google, Password, or Email OTP
                        </div>
                      </div>
                    </div>
                    <span style={{ color: '#5EEAD4', fontWeight: 700 }}>→</span>
                  </a>
                );
              })}

              <a
                href="/partner-portals/phlebo-app"
                onClick={(e) => handleSpaLink(e, '/partner-portals/phlebo-app')}
                style={{
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  borderRadius: '12px',
                  padding: '11px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  textDecoration: 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.25rem' }}>📱</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#FDE68A' }}>
                      Field Phlebotomists — Mobile App Only
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#FEF3C7' }}>
                      Field riders sign in exclusively through the LabSetu Mobile App.
                    </div>
                  </div>
                </div>
                <span style={{ color: '#FDE68A', fontWeight: 700 }}>→</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Role Cards Overview */}
      <section className="landing-section">
        <div className="landing-section-head">
          <h2>Choose Your Workspace Portal</h2>
          <p>
            Every account is added by our Platform Admin ({ADMIN_LOGIN_EMAIL}) and opens only its
            matching dashboard. Signing into another role portal is automatically blocked.
          </p>
        </div>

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
                  onClick={(e) => handleSpaLink(e, loginHref)}
                >
                  Sign In to {ROLE_LABELS[card.role]} →
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Stage Custody Workflow */}
      <section style={{ background: '#FFFFFF', borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0' }}>
        <div className="landing-section">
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

          <div style={{ marginTop: '20px', textAlign: 'center' }}>
            <a
              href="/how-it-works"
              onClick={(e) => handleSpaLink(e, '/how-it-works')}
              style={{ color: '#0D9488', fontWeight: 700, textDecoration: 'none', fontSize: '0.92rem' }}
            >
              Open Dedicated How It Works Page →
            </a>
          </div>
        </div>
      </section>

      {/* Account Security Summary */}
      <section className="landing-section">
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
                PRIMARY ADMIN CONTACT
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '4px' }}>
                {ADMIN_LOGIN_EMAIL}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#CBD5E1', marginTop: '2px' }}>
                Supports Google, Password &amp; Email OTP Sign-In
              </div>
            </div>
            <a
              href={`/login?role=${UserRole.ADMIN}`}
              className="btn-hero-primary"
              style={{ width: '100%', justifyContent: 'center', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.ADMIN}`)}
            >
              Sign In to Admin Portal →
            </a>
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
}
