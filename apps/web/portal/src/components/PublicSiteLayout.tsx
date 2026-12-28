import { type ReactNode, useEffect, useRef, useState } from 'react';
import { LABSETU_THEME, UserRole } from '@diagnostic/shared';
import { LabSetuLogo } from '@diagnostic/shared/web/LabSetuLogo';
import { fetchPhleboAppRelease } from '../services/phleboReleaseService';

export interface PublicSiteLayoutProps {
  activePath: string;
  onNavigate: (path: string) => void;
  children: ReactNode;
}

export function PublicSiteLayout({
  activePath,
  onNavigate,
  children,
}: PublicSiteLayoutProps) {
  const [portalsDropdownOpen, setPortalsDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePortalsOpen, setMobilePortalsOpen] = useState(false);
  const [developedBy, setDevelopedBy] = useState('Vikas Yadav');
  const closeTimerRef = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchPhleboAppRelease()
      .then((rel) => {
        if (rel?.developedBy?.trim()) {
          setDevelopedBy(rel.developedBy.trim());
        }
      })
      .catch(() => {});
  }, []);

  const handleSpaLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setPortalsDropdownOpen(false);
    setMobileMenuOpen(false);
    onNavigate(href);
  };

  const openPortalsDropdown = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setPortalsDropdownOpen(true);
  };

  const scheduleClosePortalsDropdown = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setPortalsDropdownOpen(false);
    }, 120);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPortalsDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPortalsDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const isPortalsActive = activePath.startsWith('/partner-portals');
  const isHowItWorksActive = activePath.startsWith('/how-it-works');
  const isSecurityActive = activePath.startsWith('/security');

  return (
    <div className="landing-root">
      <nav className="landing-nav" aria-label="Main navigation">
        <div className="landing-nav-inner">
          <a
            href="/"
            className="landing-brand"
            style={{ textDecoration: 'none' }}
            onClick={(e) => handleSpaLink(e, '/')}
          >
            <LabSetuLogo variant="full" width={42} height={42} alt="LabSetu" />
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.1 }}>
                {LABSETU_THEME.brand.name}
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#0D9488' }}>
                Diagnostic Sample Pickup &amp; Lab Network
              </div>
            </div>
          </a>

          <div className="landing-nav-links">
            <div
              ref={dropdownRef}
              className="landing-nav-dropdown-wrap"
              onMouseEnter={openPortalsDropdown}
              onMouseLeave={scheduleClosePortalsDropdown}
            >
              <a
                href="/partner-portals"
                className={`landing-nav-link${isPortalsActive ? ' active' : ''}`}
                aria-expanded={portalsDropdownOpen}
                aria-haspopup="menu"
                onClick={(e) => handleSpaLink(e, '/partner-portals')}
              >
                Partner Portals <span style={{ fontSize: '0.72rem' }}>▾</span>
              </a>
              <div
                role="menu"
                className={`landing-nav-dropdown-panel${portalsDropdownOpen ? ' open' : ''}`}
                onMouseEnter={openPortalsDropdown}
                onMouseLeave={scheduleClosePortalsDropdown}
              >
                <div className="landing-nav-dropdown-card">
                  <a
                    role="menuitem"
                    href="/partner-portals"
                    className="landing-dropdown-item"
                    onClick={(e) => handleSpaLink(e, '/partner-portals')}
                  >
                    <span className="landing-dropdown-item-title">📋 All Partner Portals Overview</span>
                    <span className="landing-dropdown-item-sub">Compare Collection, Reference Lab &amp; Admin access</span>
                  </a>
                  <a
                    role="menuitem"
                    href={`/login?role=${UserRole.SMALL_LAB}`}
                    className="landing-dropdown-item"
                    onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.SMALL_LAB}`)}
                  >
                    <span className="landing-dropdown-item-title">🏥 Collection Center / Small Lab</span>
                    <span className="landing-dropdown-item-sub">Book pickups, track tubes &amp; download reports</span>
                  </a>
                  <a
                    role="menuitem"
                    href={`/login?role=${UserRole.LARGE_LAB}`}
                    className="landing-dropdown-item"
                    onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.LARGE_LAB}`)}
                  >
                    <span className="landing-dropdown-item-title">🔬 Reference Testing Lab</span>
                    <span className="landing-dropdown-item-sub">Verify handovers, upload reports &amp; payouts</span>
                  </a>
                  <a
                    role="menuitem"
                    href={`/login?role=${UserRole.ADMIN}`}
                    className="landing-dropdown-item"
                    onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.ADMIN}`)}
                  >
                    <span className="landing-dropdown-item-title">🛡️ Admin Operations Console</span>
                    <span className="landing-dropdown-item-sub">Manage labs, phlebotomists &amp; settlements</span>
                  </a>
                  <a
                    role="menuitem"
                    href="/partner-portals/phlebo-app"
                    className="landing-dropdown-item"
                    onClick={(e) => handleSpaLink(e, '/partner-portals/phlebo-app')}
                  >
                    <span className="landing-dropdown-item-title">📱 Field Phlebotomist App</span>
                    <span className="landing-dropdown-item-sub">Android app for sample pickup &amp; handover OTP</span>
                  </a>
                </div>
              </div>
            </div>

            <a
              href="/how-it-works"
              className={`landing-nav-link${isHowItWorksActive ? ' active' : ''}`}
              onClick={(e) => handleSpaLink(e, '/how-it-works')}
            >
              How It Works
            </a>
            <a
              href="/security"
              className={`landing-nav-link${isSecurityActive ? ' active' : ''}`}
              onClick={(e) => handleSpaLink(e, '/security')}
            >
              Account Security
            </a>
          </div>

          <div className="landing-nav-actions">
            <a
              href={`/login?role=${UserRole.ADMIN}`}
              className="btn-secondary"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.ADMIN}`)}
            >
              Admin Sign In
            </a>
            <a
              href={`/login?role=${UserRole.SMALL_LAB}`}
              className="btn-primary"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.SMALL_LAB}`)}
            >
              Partner Login →
            </a>
          </div>

          <button
            type="button"
            className="landing-mobile-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>

        {/* Responsive Mobile Drawer */}
        <div className={`landing-mobile-drawer${mobileMenuOpen ? ' open' : ''}`}>
          <button
            type="button"
            className="landing-mobile-link"
            aria-expanded={mobilePortalsOpen}
            onClick={() => setMobilePortalsOpen((prev) => !prev)}
          >
            <span>Partner Portals</span>
            <span>{mobilePortalsOpen ? '▴' : '▾'}</span>
          </button>
          {mobilePortalsOpen && (
            <div className="landing-mobile-submenu">
              <a
                href="/partner-portals"
                className="landing-mobile-link"
                onClick={(e) => handleSpaLink(e, '/partner-portals')}
              >
                📋 All Partner Portals
              </a>
              <a
                href={`/login?role=${UserRole.SMALL_LAB}`}
                className="landing-mobile-link"
                onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.SMALL_LAB}`)}
              >
                🏥 Collection Center / Small Lab
              </a>
              <a
                href={`/login?role=${UserRole.LARGE_LAB}`}
                className="landing-mobile-link"
                onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.LARGE_LAB}`)}
              >
                🔬 Reference Testing Lab
              </a>
              <a
                href={`/login?role=${UserRole.ADMIN}`}
                className="landing-mobile-link"
                onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.ADMIN}`)}
              >
                🛡️ Admin Operations Console
              </a>
              <a
                href="/partner-portals/phlebo-app"
                className="landing-mobile-link"
                onClick={(e) => handleSpaLink(e, '/partner-portals/phlebo-app')}
              >
                📱 Field Phlebotomist App
              </a>
            </div>
          )}

          <a
            href="/how-it-works"
            className="landing-mobile-link"
            onClick={(e) => handleSpaLink(e, '/how-it-works')}
          >
            How It Works
          </a>
          <a
            href="/security"
            className="landing-mobile-link"
            onClick={(e) => handleSpaLink(e, '/security')}
          >
            Account Security
          </a>
          <a
            href="/privacy"
            className="landing-mobile-link"
            onClick={(e) => handleSpaLink(e, '/privacy')}
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            className="landing-mobile-link"
            onClick={(e) => handleSpaLink(e, '/terms')}
          >
            Terms &amp; Conditions
          </a>
          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <a
              href={`/login?role=${UserRole.ADMIN}`}
              className="btn-secondary"
              style={{ flex: 1, textDecoration: 'none', textAlign: 'center' }}
              onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.ADMIN}`)}
            >
              Admin Sign In
            </a>
            <a
              href={`/login?role=${UserRole.SMALL_LAB}`}
              className="btn-primary"
              style={{ flex: 1, textDecoration: 'none', textAlign: 'center' }}
              onClick={(e) => handleSpaLink(e, `/login?role=${UserRole.SMALL_LAB}`)}
            >
              Partner Login →
            </a>
          </div>
        </div>
      </nav>

      <main>{children}</main>

      <footer style={{ borderTop: '1px solid #E2E8F0', background: '#FFFFFF', padding: '32px 24px', textAlign: 'center', fontSize: '0.84rem', color: '#64748B' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
            <a
              href="/"
              onClick={(e) => handleSpaLink(e, '/')}
              style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}
            >
              Home
            </a>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <a
              href="/partner-portals"
              onClick={(e) => handleSpaLink(e, '/partner-portals')}
              style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}
            >
              Partner Portals
            </a>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <a
              href="/how-it-works"
              onClick={(e) => handleSpaLink(e, '/how-it-works')}
              style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}
            >
              How It Works
            </a>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <a
              href="/security"
              onClick={(e) => handleSpaLink(e, '/security')}
              style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}
            >
              Account Security
            </a>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <a
              href="/privacy"
              onClick={(e) => handleSpaLink(e, '/privacy')}
              style={{ color: '#0D9488', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem' }}
            >
              Privacy Policy
            </a>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <a
              href="/terms"
              onClick={(e) => handleSpaLink(e, '/terms')}
              style={{ color: '#0D9488', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem' }}
            >
              Terms &amp; Conditions
            </a>
          </div>
          <div>
            © {new Date().getFullYear()} {LABSETU_THEME.brand.name} Diagnostics Network • Connected Sample Pickup &amp; Lab Reporting • All Rights Reserved
          </div>
          <div style={{ marginTop: '4px', fontWeight: 700, color: '#0F766E', fontSize: '0.82rem' }}>
            Developed by {developedBy}
          </div>
        </div>
      </footer>
    </div>
  );
}
