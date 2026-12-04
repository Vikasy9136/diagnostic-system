# LabSetu Website Navigation, Routing & Page Structure Audit

**Audit Date**: 2026-12-04  
**Primary Web App**: `apps/web/portal` (`https://labsetu-diagnostics.web.app`)  
**Routing Mechanism**: Custom History API (`window.history.pushState` / `popstate`) in `apps/web/portal/src/App.tsx` and `apps/web/portal/src/dashboards/useDashboardPageRouter.ts`, backed by Firebase Hosting SPA rewrite (`** -> /index.html` in `firebase/firebase.json`).

---

## 1. Discovered Routes & Page Component Mapping

### A. Public & Auth Routes (`apps/web/portal/src/App.tsx`)

| URL Path | Page Component | Implementation Type | Direct URL / Refresh / Back-Forward |
| :--- | :--- | :--- | :--- |
| `/` | `LandingPage` | Single-page landing view with `#roles`, `#workflow`, `#security` sections | Supported |
| `/login` (`?role=small_lab\|large_lab\|admin`) | `LoginPage` | Independent route view | Supported |
| `/forgot-password` | `ForgotPasswordPage` | Independent route view | Supported |
| `/reset-password` (or `?mode=resetPassword&oobCode=...`) | `ResetPasswordPage` | Independent route view | Supported |
| `/privacy`, `/privacy-policy` | `PrivacyPolicyPage` | Independent route view | Supported |
| `/terms`, `/terms-and-conditions`, `/terms-of-service` | `TermsConditionsPage` | Independent route view | Supported |
| `/mobile-google-auth` | `MobileGoogleAuthPage` | Independent route view (Android OAuth bridge) | Supported |
| `/mobile-scanner`, `/scan` | `MobileScannerPage` | Independent route view (QR barcode bridge) | Supported |

### B. Authenticated Portal Routes (`useDashboardPageRouter.ts` + `DashboardShell.tsx`)
When authenticated, `SmallLabDashboard`, `LargeLabDashboard`, and `AdminDashboard` use `useDashboardPageRouter` to sync each sidebar navigation item with real browser URLs (`pushState`, `popstate`, `document.title`) across:
- `/dashboard`, `/new-booking`, `/patients`, `/catalogue`, `/partner-labs`, `/bookings`, `/reports`, `/payments`, `/support`
- `/live-ops`, `/labs`, `/phlebotomists`, `/samples`, `/commission`, `/zones`, `/users`, `/employees`, `/org-structure`, `/finance-ops`, `/marketing-growth`, `/product-tech`, `/audit-logs`, `/analytics`, `/settings`
- `/incoming`, `/testing`, `/rates`, `/settlements`

---

## 2. Links That Are Sections/Tabs vs Separate Pages
- On `LandingPage.tsx`, `Partner Portals` (`#roles`), `How It Works` (`#workflow`), and `Account Security` (`#security`) are **in-page anchor sections** of `/` (appropriate for a landing page, not separate pages).
- Inside `DashboardShell.tsx`, sidebar navigation items update real browser paths (`/bookings`, `/payments`, `/settings`, etc.) and support Back/Forward history, while sub-tabs inside a view (e.g. Banking vs Profile inside Settings) behave as in-page tabs.

---

## 3. Confirmed Issues Found During Code Audit

1. **Missing Mobile Navigation Menu (`LandingPage.tsx` + `index.css` lines 152–154)**:
   - At `<= 900px` viewport width, `.landing-nav-links` is hidden with `display: none`, and **no hamburger button or mobile drawer exists** on `LandingPage.tsx`.
   - Mobile users lose access to top-navbar section links, and the two action buttons (`Admin Sign In`, `Partner Login →`) crowd narrow viewports (`<= 480px`).
2. **Missing Desktop Hover/Click Dropdown for Partner Portals (`LandingPage.tsx`)**:
   - `Partner Portals` in the desktop navbar is a plain `<a href="#roles">` with no dropdown menu for quick portal selection (Small Lab Portal, Large Lab Portal, Admin Portal, Field Phlebo Mobile App).
3. **Footer Legal Links Not Real `<a href>` Links (`LandingPage.tsx` lines 453–467)**:
   - `Privacy Policy` and `Terms & Conditions` in the footer are `<button>` elements without `href`, preventing standard middle-click / "Open in new tab" navigation to `/privacy` and `/terms`.
4. **Placeholder / Dead Links Check**:
   - Confirmed `0` occurrences of `href="#"` or empty `onClick={() => {}}` handlers in `apps/web/portal/src/`.
5. **No Unused/Disconnected Page Files**:
   - All top-level page components (`LandingPage`, `LoginPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `PrivacyPolicyPage`, `TermsConditionsPage`, `MobileGoogleAuthPage`, `MobileScannerPage`) are wired cleanly in `App.tsx`.

---

## 4. Recommended & Applied Fixes
1. Add a **Partner Portals** hover + click dropdown in `LandingPage.tsx` desktop navbar with:
   - Cursor-safe hover bridge (no flicker when moving from parent trigger to menu)
   - `Escape` key and outside-click dismissal
   - Direct SPA navigation to Small Lab Login (`/login?role=small_lab`), Large Lab Login (`/login?role=large_lab`), Admin Login (`/login?role=admin`), and Field Phlebo App section (`#roles`)
   - Smooth CSS open/close transition and high `z-index`
2. Add a **responsive Hamburger Menu & Mobile Drawer** (`<= 900px`) in `LandingPage.tsx` with:
   - Expandable/collapsible `Partner Portals` submenu on touch/click
   - Direct links to `How It Works`, `Account Security`, `Privacy Policy`, `Terms & Conditions`, `Admin Sign In`, and `Partner Login`
   - Automatic close on route navigation or `Escape`, and zero horizontal overflow
3. Convert footer `Privacy Policy` and `Terms & Conditions` triggers to semantic `<a href="/privacy">` and `<a href="/terms">` SPA links (`e.preventDefault()` + router navigation) so both SPA routing and "Open in new tab" work.
