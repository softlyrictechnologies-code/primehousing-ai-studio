# PRIME HOUSING & PROPERTIES — Final Security Audit Verification & Production Readiness Report

**Application**: PRIME HOUSING & PROPERTIES (`https://primehousing.co.in`)  
**Repository**: `https://github.com/softlyrictechnologies-code/primehousing-ai-studio`  
**Firebase Project**: `prime-housing-72330`  
**Hosting & Deployment**: Static React/Vite SPA on GitHub Pages via `.github/workflows/deploy.yml` (untouched)  
**Audit Date**: 2026-11-30  

---

## 1. Executive Summary & Overall Production-Readiness Verdict

| Domain | Status | Summary |
|---|---|---|
| Application Source Code & URL/XSS Hardening (`SEC-01`, `SEC-03`, `SEC-04`, `SEC-06`, `SEC-07`) | **FIXED / PASS** | Re-inspection uncovered remaining unguarded `<img>` and lightbox sinks in `ProjectDetailsTemplate.tsx`, `ProjectFormModal.tsx`, and `PropertyFormModal.tsx` plus backslash/origin edge cases in `urlSecurity.ts`; all are now sanitized and covered by unit tests (41/41 passing). |
| Firestore Rules PII Immutability & RBAC (`SEC-02`, `SEC-05`, `SEC-07`) | **PASS** | `firestore.rules` enforces strict schema whitelists on public intake, `affectedKeys().hasOnly(...)` immutability on customer PII during staff updates, `adminLogs.details` size bounds, active-admin checks, and `super_admin` isolation. |
| Firebase Storage Enumeration Hardening | **FIXED** | Changed `/properties/{propertyId}/{fileName}` and `/projects/{projectId}/{folderCategory}/{fileName}` from `allow read: if true` to `allow get: if true; allow list: if isStaff();`, eliminating unauthenticated `listAll()` filename enumeration while preserving direct image/PDF rendering. |
| Firebase App Check Readiness (`SEC-09`) | **FIXED (Code) / NEEDS REVIEW (Console)** | `src/firebase.js` now conditionally initializes `ReCaptchaV3Provider` App Check when `VITE_FIREBASE_APP_CHECK_SITE_KEY` is configured. Enforcement in Firebase Console remains **not active** until `primehousing.co.in` is registered and the site key is deployed. |
| Dependency & Supply-Chain Audit (`SEC-08`) | **FIXED (Dev) / NEEDS REVIEW (Upstream)** | Resolved `esbuild` advisory `GHSA-g7r4-m6w7-qqqr` by updating `esbuild` to `0.28.2`. Total `npm audit` findings dropped from 19 to 18 (4 high in `@grpc/grpc-js` inside Node-only Firestore paths, not bundled into browser `dist/`; 14 dev-only in `firebase-tools` / `@firebase/rules-unit-testing`). |
| Live Production HTTP Security Headers | **FAIL / NEEDS REVIEW** | Live `curl -sSI https://primehousing.co.in` shows HSTS (`max-age=31556952`) **PASS**, while `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options` are absent (`GitHub.com` / Fastly origin). Requires CDN/Cloudflare Transform Rules. |
| Firebase Rules Deployment & Emulator Suite Parity | **BLOCKED (Local) / NEEDS REVIEW (Prod)** | `npm run test:rules` is locally **BLOCKED** (`java` absent in container; CI workflow `.github/workflows/test.yml` uses Java 21). Live Firebase Console rule parity cannot be verified from container without CLI credentials; operator must run `firebase deploy --only firestore:rules,storage`. |
| GitHub Repository Security Features | **NEEDS REVIEW** | `SECURITY.md` and `.github/workflows/test.yml` are verified in-repo; GitHub UI toggles (Private Vulnerability Reporting, Dependabot alerts/updates, Secret Scanning + Push Protection, Code Scanning) require repository admin verification. |

**Overall Verdict**: **CODEBASE HARDENED (`PASS` / `FIXED`) — PRODUCTION ROLLOUT `NEEDS REVIEW` / `BLOCKED` PENDING OPERATOR DEPLOYMENT STEPS** (rules deployment, App Check Console registration, Cloudflare security headers, and GitHub security UI verification).

---

## 2. Audit Scope, Architecture & Asset Inventory

- **Frontend Stack**: React 19, TypeScript, Vite 8 (`dist/` static build), Tailwind CSS v4, React Router v7 (`BrowserRouter`).
- **Public Routes** (`src/App.tsx`):
  - `/` (`HomePage.tsx`)
  - `/properties` (`PropertiesPage.tsx`)
  - `/properties/:id` (`PropertyDetailsPage.tsx`)
  - `/projects/:slug` (`ProjectDetailsPage.tsx` -> `ProjectDetailsTemplate.tsx`)
  - `/submit-land` (`SubmitLandPage.tsx`)
  - `/about` (`AboutPage.tsx`)
  - `/contact` (`ContactPage.tsx`)
- **Admin Routes** (`src/App.tsx`, protected by `AdminGuard.tsx` & `AdminAuthContext.tsx`):
  - `/admin/login` (`AdminLoginPage.tsx`)
  - `/admin` (`AdminDashboardPage.tsx`)
  - `/admin/submissions` (`AdminSubmissionsPage.tsx`)
  - `/admin/properties` (`AdminPropertiesPage.tsx`)
  - `/admin/projects` (`AdminProjectsPage.tsx`)
  - `/admin/enquiries` (`AdminEnquiriesPage.tsx`)
  - `/admin/locations` (`AdminLocationsPage.tsx`)
  - `/admin/content` (`AdminContentPage.tsx`)
- **Services & Security Helpers**:
  - Client Firebase SDK init: `src/firebase.js` (public Web App config + conditional App Check; zero Admin SDK keys).
  - Public Services: `src/services/inquiryService.js`, `src/services/contactService.js`, `src/services/sellerService.js`, `src/services/projectService.js`, `src/services/propertyService.js`, `src/services/locationService.js`, `src/services/insightService.js`, `src/services/publicSiteContent.js`, `src/services/storageService.js`, `src/services/userService.js`, `src/services/firebaseUtils.js`.
  - Admin Services: `src/admin/services/adminAuthContext`, `adminDashboardService.js`, `adminInquiryService.js`, `adminLogService.js`, `adminProjectService.js`, `adminPropertyService.js`, `adminSubmissionService.js`, `adminUserService.js`.
  - Input/URL Sanitization: `src/utils/urlSecurity.ts`, `src/utils/formatters.ts`.

---

## 3. Phase 1 Re-Verification Matrix (`SEC-01` through `SEC-08`)

| Finding ID | Prior Claim | Independent Re-Verification Result | Verdict |
|---|---|---|---|
| **SEC-01** | Dynamic URLs & protocol injection fixed | **Partially incomplete on initial check**: `googleMapsUrl`, `brochure.url`, `ResilientImage`, `tel:`, `mailto:`, and `HomePage` CSS background were covered, **but** `ProjectDetailsTemplate.tsx` still rendered raw `<img src>` tags (amenity cards, overview visual, why section visual, route map, QR code, `primaryPlan` + `setLightbox`, gallery items) and `ProjectFormModal.tsx` / `PropertyFormModal.tsx` rendered raw `<img src>` previews. **All remaining sinks + backslash/origin validation were fixed in this verification pass.** | **FIXED -> PASS** |
| **SEC-02** | Staff modification of customer & landowner PII blocked | Verified directly in `firestore.rules` L201–206 (`inquiries`), L228–233 (`contactMessages`), and L286–296 (`sellerSubmissions`). Updates require `request.resource.data.diff(resource.data).affectedKeys().hasOnly(...)` covering triage fields only (`status`, `reviewStatus`, `adminNotes`, `reviewedAt`, `updatedAt`, `convertedPropertyId`) with status enum checks and `request.time` validation. Corresponding deny/allow tests exist in `tests/firestore.rules.test.ts`. | **PASS** *(Rules emulator blocked locally by missing Java; see Section 15)* |
| **SEC-03** | Unsafe admin login redirect paths fixed | Verified in `src/pages/admin/AdminLoginPage.tsx` L13 calling `sanitizeAdminRedirectPath((location.state as { from?: string } | null)?.from)`. Rejects external URLs, `//`, `\`, control chars, `/admin-fake`, and non-`/admin` routes, returning `/admin`. | **PASS** |
| **SEC-04** | Seller submission validation & file limits fixed | Verified in `src/services/sellerService.js` L31–46 (email regex validation, max 10 `imageFiles` cap) and L67–72 (`sanitizeSafeUrl` filtering on pre-supplied `input.images`), backed by orphan file cleanup in `catch` (L117–119) and 5 MB JPEG/PNG/WebP rules in `storage.rules`. | **PASS** |
| **SEC-05** | Admin registry UID, email & role validation fixed | Verified in `src/admin/services/adminUserService.js` L129–151 enforcing `^[A-Za-z0-9_-]{3,128}$` UID check, valid email regex, and strict role allowlist `['super_admin', 'admin', 'editor', 'support']`, paired with `allow create, update, delete: if isSuperAdmin()` in `firestore.rules` L304. | **PASS** |
| **SEC-06** | Contact email validation fixed | Verified in `src/services/contactService.js` L26–28 (`if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))`) matching `isValidOptionalEmail` in `firestore.rules` L77–83. | **PASS** |
| **SEC-07** | Duplicate submissions & `adminLogs` size bounds fixed | Verified synchronous `submitLockRef = useRef(false)` guards across `EnquiryModal.tsx` L18/26/46, `PropertyDetailsPage.tsx`, `ContactPage.tsx` L20/45/65, `SubmitLandPage.tsx`, and `ProjectDetailsTemplate.tsx`; verified `request.resource.data.details.keys().size() <= 10` in `firestore.rules` L349 and array/map guard in `src/admin/services/adminLogService.js`. | **PASS** |
| **SEC-08** | npm dependency vulnerabilities reviewed | Prior report documented 19 advisories without patching `esbuild`. Safe upgrade to `esbuild@^0.28.2` eliminated the low advisory (now 18 total: 4 prod high Node-only `@grpc/grpc-js`, 14 dev-only). Breaking `--force` downgrades (`firebase@9.14.0`, `firebase-tools@13.11.2`) properly avoided. | **FIXED (Partial) / NEEDS REVIEW** |

---

## 4. Additional Vulnerabilities Uncovered & Remediated in This Pass

1. **Remaining Unguarded `<img>` & Lightbox URL Sinks (`src/components/ProjectDetailsTemplate.tsx`, `src/components/ProjectFormModal.tsx`, `src/components/PropertyFormModal.tsx`) — `FIXED`**  
   - **Finding**: While `ResilientImage` sanitized its `src`, raw `<img src>` tags in `AmenityImageCard`, `overviewVisual.url`, `whySectionVisual.url`, `routeMap.image.url`, `routeMap.qrCode.url`, `primaryPlan.url` (including its `onClick={() => setLightbox(...)}` handler), `combinedGalleryFigures` thumbnails, and admin form previews did not route through `sanitizeImageUrl`.  
   - **Remediation**: Applied `sanitizeImageUrl` to every remaining `<img>` source and routed `primaryPlan` zoom clicks through `openImageLightbox`. Tightened `sanitizeSafeUrl` & `sanitizeImageUrl` in `src/utils/urlSecurity.ts` to also reject backslashes (`\`) and validate relative paths resolve strictly to `https://primehousing.co.in`.
2. **Unauthenticated Storage Folder Enumeration (`storage.rules` L83–98) — `FIXED`**  
   - **Finding**: `/properties/{propertyId}/{fileName}` and `/projects/{projectId}/{folderCategory}/{fileName}` used `allow read: if true;`, permitting anonymous `listAll()` enumeration of uploaded filenames (including draft/unpublished property or project assets).  
   - **Remediation**: Split read into `allow get: if true;` and `allow list: if isStaff();`. Verified `listAll` is unused in `src/` and added positive/negative `listAll()` tests in `tests/storage.rules.test.ts`.
3. **Firebase App Check Integration (`SEC-09`, `src/firebase.js`, `.env.example`) — `FIXED (Code)`**  
   - Added `resolveAppCheckSiteKey()` and conditional `initializeAppCheck(app, { provider: new ReCaptchaV3Provider(appCheckSiteKey), isTokenAutoRefreshEnabled: true })` guarded by `typeof window !== 'undefined' && appCheckSiteKey`.
4. **`esbuild` Dev-Server Arbitrary File Read Advisory (`GHSA-g7r4-m6w7-qqqr`) — `FIXED`**  
   - Upgraded `esbuild` devDependency from `^0.27.0` (`0.27.7`) to `^0.28.2` (`0.28.2`) and synced `package-lock.json`.

---

## 5. Complete Firestore Security Rules Permissions Matrix (`firestore.rules`)

All roles require an active Firebase Auth session without `admins/{uid}.active == false`.

| Collection | Public / Unauthenticated | `support` (Rank 1) | `editor` (Rank 2) | `admin` (Rank 3) | `super_admin` (Rank 4) | Schema / Constraints |
|---|---|---|---|---|---|---|
| `websiteContent/{docId}` | `get`: `site`, `main`, or `published==true`; `list`: `published==true` | Full `read` | `read`, `create`, `update` | `read`, `create`, `update`, `delete` | Full | CMS site/hero copy |
| `siteSettings/{docId}` | `get`: `main` or `published==true`; `list`: denied | Full `read` | `read`, `create`, `update` | `read`, `create`, `update`, `delete` | Full | Public settings doc (`main`) |
| `settings/{docId}` | `get`: `content`; `list`: denied | Full `read` | `read`, `create`, `update` | `read`, `create`, `update`, `delete` | Full | Public config doc (`content`) |
| `properties/{propertyId}` | `read`: `published==true` only | Full `read` | `read`, `create`, `update` | `read`, `create`, `update`, `delete` | Full | Draft/archived properties hidden publicly |
| `projects/{projectId}` | `read`: `status=='published'` or `published==true` | Full `read` | Conditional (`canStaffModifyProject`) | Conditional (`canStaffModifyProject`) | Full (including `super_admin_only`) | Enforces `editPermissions.accessMode` & `allowedRoles` |
| `locations/{locationId}` | `read`: `active==true` only | Full `read` | `read`, `create`, `update` | `read`, `create`, `update`, `delete` | Full | Inactive locations hidden publicly |
| `insights/{insightId}` | `read`: `published==true` only | Full `read` | `read`, `create`, `update` | `read`, `create`, `update`, `delete` | Full | Draft insights hidden publicly |
| `inquiries/{inquiryId}` | `create` only; `read`/`update`/`delete` **DENIED** | `read`, `update` (triage only) | `read`, `update` (triage only) | `read`, `update` (triage only), `delete` | `read`, `update` (triage only), `delete` | Strict 14-field whitelist, 10-digit phone, `status=='new'`, `createdAt==request.time`; PII immutable on `update` |
| `contactMessages/{messageId}` | `create` only; `read`/`update`/`delete` **DENIED** | `read`, `update` (triage only) | `read`, `update` (triage only) | `read`, `update` (triage only), `delete` | `read`, `update` (triage only), `delete` | Strict 8-field whitelist, 10-digit phone, `status=='new'`, `createdAt==request.time`; PII immutable on `update` |
| `sellerSubmissions/{submissionId}` | `create` only; `read`/`update`/`delete` **DENIED** | `read`, `update` (triage only) | `read`, `update` (triage only) | `read`, `update` (triage only), `delete` | `read`, `update` (triage only), `delete` | Strict 24-field whitelist, `consentToContact==true`, max 10 `images`/`storagePaths`, `status=='pending'`; PII immutable |
| `admins/{uid}` | **DENIED** | `get` own or staff; `list` staff | `get` / `list` | `get` / `list` | Full `read`, `create`, `update`, `delete` | Prevents privilege self-escalation |
| `users/{uid}` | **DENIED** (Self `create`/`update` requires Firebase Auth `uid == request.auth.uid`) | `read` any | `read` any | `read` any | Full (+ `delete`) | Owner keys restricted to `['uid','email','name','phone','createdAt','updatedAt']`; no `role` write |
| `adminLogs/{logId}` | **DENIED** | `read`, `create` (`uid` bound) | `read`, `create` (`uid` bound) | `read`, `create` (`uid` bound) | `read`, `create` (`uid` bound) | Immutable (`update, delete: if false`); `details` map <= 10 keys |
| `/{document=**}` | **DENIED** | **DENIED** | **DENIED** | **DENIED** | **DENIED** | Default-deny catch-all |

---

## 6. Complete Firebase Storage Security Rules Matrix (`storage.rules`)

| Storage Path | Public / Visitor | `support` | `editor` | `admin` / `super_admin` | Constraints |
|---|---|---|---|---|---|
| `/logo.png` | `read` (`get` + `list`) | `read` | `read` | `read` | `write: if false` |
| `/properties/{propertyId}/{fileName}` | `get` **ALLOWED**, `list` **DENIED** | `get`, `list` | `get`, `list`, `create`, `update`, `delete` | `get`, `list`, `create`, `update`, `delete` | Images `jpeg/png/webp <= 5 MB`; PDF `<= 15 MB` only for `project_*` IDs |
| `/projects/{projectId}/{folderCategory}/{fileName}` | `get` **ALLOWED**, `list` **DENIED** | `get`, `list` | `get`, `list`, `create`, `update`, `delete` | `get`, `list`, `create`, `update`, `delete` | Images `jpeg/png/webp <= 5 MB` or PDF `<= 15 MB` |
| `/sellerSubmissions/{submissionId}/{fileName}` | `create` only (`resource == null`, valid image); `read`/`list`/`update`/`delete` **DENIED** | `read` (`get` + `list`) | `read`, `create`, `update` | `read`, `create`, `update`, `delete` | Strictly `image/(jpeg|png|webp)`, `0 < size <= 5 MB`, no overwrite by visitors |
| `/{allPaths=**}` | **DENIED** | **DENIED** | **DENIED** | **DENIED** | Default-deny catch-all |

---

## 7. Complete Customer & Landowner PII Inventory

| Surface & Route | Target Store | Collected PII Fields | Client Validation | Server Rule Validation | Immutability & Access |
|---|---|---|---|---|---|
| Property & Project Enquiries (`/properties/:id`, `/projects/thangaraj-city`, `EnquiryModal`) | `inquiries/{id}` | `name`, `phone`, `email` (opt), `address` (opt), `message` | Trimmed bounds, 10-digit normalized Indian phone, email format, non-empty message, `submitLockRef` | 14-key whitelist, `^[0-9]{10}$`, email regex, `status == 'new'`, `project-detail` requires `projectName` + `enquiryCategory`, `createdAt == request.time` | Private (`read: if isStaff()`); PII immutable on staff `update`; `admin+` delete |
| General Contact (`/contact`) | `contactMessages/{id}` | `name`, `phone`, `email` (opt), `subject`, `message` | Name required, 10-digit phone, email format, >= 10 char message, `submitLockRef` | 8-key whitelist, `^[0-9]{10}$`, email regex, `status == 'new'`, `createdAt == request.time` | Private (`read: if isStaff()`); PII immutable on staff `update`; `admin+` delete |
| Landowner Listing Intake (`/submit-land`) | `sellerSubmissions/{id}` + Storage `sellerSubmissions/{id}/*` | `sellerName`, `sellerPhone`, `sellerEmail` (opt), property `location`, `districtTownVillage`, `expectedPrice`, `description`, `images` (max 10) | Required landowner fields, 10-digit phone, email format, consent checkbox, <= 10 images, orphan Storage cleanup on failure, `submitLockRef` | 24-key whitelist, `consentToContact == true`, positive numeric bounds, `<= 10` image URLs/paths, Storage `jpeg/png/webp <= 5 MB`, `status == 'pending'` | Private (`read: if isStaff()`); PII immutable on staff `update`; `admin+` delete |
| Authenticated Profiles (`userService.js`) | `users/{uid}` | `uid`, `email`, `name`, `phone` | Trimmed lengths | Authenticated `uid == request.auth.uid`, 6-key create / 5-key update whitelist, zero role fields | Self or `isStaff()` read; `super_admin` delete |
| Admin Staff Registry (`AdminAuthContext` / `adminUserService.js`) | `admins/{uid}` | `uid`, `email`, `name`, `role`, `active` | UID regex, email regex, explicit 4-role allowlist | Managed exclusively (`create`/`update`/`delete`) by `isSuperAdmin()` | Staff read; `super_admin` write/delete |

---

## 8. Authentication, RBAC & Admin Session Security

- Verified in `src/admin/context/AdminAuthContext.tsx`:
  - Uses Firebase Auth `signInWithEmailAndPassword` and forces token refresh (`user.getIdTokenResult(true)`) on sign-in and auth state changes.
  - Checks **both** custom token claims (`superAdmin`, `admin`, `role`) **and** `admins/{uid}` registry (`active !== false`). Any account marked `active: false` is immediately signed out and denied access in both React (`AdminAuthContext`) and Firebase rules (`isAdminDocInactive(uid)` in `firestore.rules` and `storage.rules`).
  - Post-login redirect target is strictly bounded to internal `/admin` paths via `sanitizeAdminRedirectPath`.
  - No Firebase Admin SDK credentials, service account JSON files, or privileged bypasses exist anywhere in the repository or `dist/` bundle (verified via bundle grep).

---

## 9. Client Output Safety & XSS / Protocol Injection Defense

- `src/utils/urlSecurity.ts` implements:
  - `sanitizeSafeUrl`: Allows `https:`, `http:`, and same-origin `/` relative paths only (blocks `javascript:`, `data:`, `vbscript:`, `file:`, `//`, `\`, control characters, and verifies `new URL(trimmed, 'https://primehousing.co.in').origin === 'https://primehousing.co.in'`).
  - `sanitizeImageUrl`: Restricts `<img src>` and lightboxes to `https:`, `http:`, safe `/` paths, `blob:`, and strict raster `data:image/(png|jpeg|jpg|webp|gif);base64,...` (blocks `data:image/svg+xml`, `javascript:`, `//`, `\`, and control chars).
  - `sanitizeCssBackgroundUrl`: Wraps `sanitizeImageUrl(..., { allowBlob: false, allowDataImage: false })` and percent-encodes `"`, `'`, `(`, `)`, `\`.
  - `sanitizeTelHref` & `sanitizeMailtoHref`: Strip injection characters (`?bcc=`, CRLF) and validate phone digits (6–18 digits) / email grammar.
- Verified zero occurrences of `dangerouslySetInnerHTML`, `eval(`, `new Function`, or `innerHTML` sinks in React components.

---

## 10. Firebase App Check (`SEC-09`) Readiness & Abuse Protection

- **Code State (`FIXED`)**: `src/firebase.js` exports `resolveAppCheckSiteKey()` and initializes `appCheck` using `initializeAppCheck(app, { provider: new ReCaptchaV3Provider(appCheckSiteKey), isTokenAutoRefreshEnabled: true })` **only** in browser context (`typeof window !== 'undefined'`) when `VITE_FIREBASE_APP_CHECK_SITE_KEY` is set to a non-placeholder value. `.env.example` documents `VITE_FIREBASE_APP_CHECK_SITE_KEY=""`.
- **Console State (`NEEDS REVIEW`)**: App Check enforcement is **not enabled** and must **not** be enforced on Firestore or Storage until the operator:
  1. Registers `https://primehousing.co.in` under reCAPTCHA v3 in Google reCAPTCHA / Firebase Console App Check (`prime-housing-72330`).
  2. Sets `VITE_FIREBASE_APP_CHECK_SITE_KEY` as a GitHub Actions repository variable/secret passed during `vite build` (or in build env).
  3. Confirms live App Check token metrics in Firebase Console before switching Firestore & Storage App Check from **Unenforced** to **Enforced**.

---

## 11. Dependency & Supply-Chain Audit (`SEC-08`)

- **Post-Patch Production Dependencies (`npm audit --omit=dev`)**: **4 high**, 0 moderate, 0 low:
  - `@grpc/grpc-js <=1.13.5` (via `@firebase/firestore` -> `@firebase/firestore-compat` -> `firebase@13.3.0`).
  - **Impact Assessment**: `@grpc/grpc-js` is Node.js-only and is **not bundled** into the browser SPA (`grep` across `dist/assets/*.js` confirms zero references). Automated fix suggests `firebase@9.14.0` (a 2022 major downgrade that breaks Firebase v13 SDK APIs and must **not** be applied).
- **Post-Patch Full Dependency Tree (`npm audit`)**: **18 total** (down from 19 after upgrading `esbuild` from `0.27.7` to `0.28.2`, eliminating `GHSA-g7r4-m6w7-qqqr`):
  - 4 high (`@grpc/grpc-js` / `firebase`),
  - 1 high (`@firebase/rules-unit-testing@6.0.0`, dev-only; suggests breaking downgrade to `2.0.7`),
  - 13 moderate (`firebase-tools@15.37.0` transitive chain: `@google-cloud/pubsub`, `@opentelemetry/core`, `archiver`, `archiver-utils`, `exegesis`, `gaxios`, `glob`, `google-gax`, `minimatch`, `rimraf`, `uuid`, `zip-stream` — CLI dev-only; suggests breaking downgrade to `13.11.2`).
- **Action Policy**: Accept documented upstream transitive risk on Node/CLI tooling until `@firebase/firestore` / `firebase-tools` release non-breaking upstream patches; never run `npm audit fix --force`.

---

## 12. Live Production HTTP Security Headers Audit (`https://primehousing.co.in`)

Observed directly via `curl -sSI https://primehousing.co.in`:
```http
HTTP/2 200
server: GitHub.com
content-type: text/html; charset=utf-8
strict-transport-security: max-age=31556952
access-control-allow-origin: *
via: 1.1 varnish
x-served-by: cache-sjc1000090-SJC
```

| Header | Observed Value | Verdict | Notes |
|---|---|---|---|
| `Strict-Transport-Security` | `max-age=31556952` | **PASS** | Enforced by GitHub Pages HTTPS |
| `Content-Security-Policy` | Absent | **FAIL / NEEDS REVIEW** | GitHub Pages does not support custom response headers |
| `X-Content-Type-Options` | Absent | **FAIL / NEEDS REVIEW** | Requires CDN/reverse proxy (`nosniff`) |
| `Referrer-Policy` | Absent | **FAIL / NEEDS REVIEW** | Requires CDN/reverse proxy (`strict-origin-when-cross-origin`) |
| `Permissions-Policy` | Absent | **FAIL / NEEDS REVIEW** | Requires CDN/reverse proxy |
| `X-Frame-Options` | Absent | **FAIL / NEEDS REVIEW** | Requires CDN/reverse proxy (`DENY` or `SAMEORIGIN`) |

**Recommended CDN / Cloudflare Transform Rules Setup** (preserves GitHub Pages hosting and `.github/workflows/deploy.yml` unchanged):
1. Proxy `primehousing.co.in` DNS (orange cloud) through Cloudflare in **Full (strict)** SSL mode pointing to GitHub Pages.
2. Add a Cloudflare **Response Header Modification Rule** matching hostname `primehousing.co.in`:
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `X-Frame-Options: DENY`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()`
   - `Content-Security-Policy` (test in `Content-Security-Policy-Report-Only` first to ensure Firebase Auth, Firestore, Storage, Google Fonts, Google Maps links, and reCAPTCHA v3 App Check work cleanly):
     `default-src 'self'; script-src 'self' https://www.google.com https://www.gstatic.com https://apis.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseappcheck.googleapis.com https://www.google.com; frame-src 'self' https://www.google.com https://*.firebaseapp.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none';`

---

## 13. GitHub Repository & CI/CD Security Posture

- **Verified in Repository**:
  - `.github/workflows/deploy.yml`: Preserved untouched per strict boundary.
  - `.github/workflows/test.yml`: `PASS` — runs `npm ci`, `npm run lint`, `npx vite build`, `npm test`, and `npm run test:rules` with Java 21 + Node 22 on every push/PR to `main`.
  - `SECURITY.md`: Updated with vulnerability reporting policy, Private Vulnerability Reporting preference, and operational rules/App Check/header guidance.
- **Needs Verification in GitHub Repository Settings (`NEEDS REVIEW`)**:
  - Private Vulnerability Reporting (Security -> Advisories)
  - Dependabot Alerts & Dependabot Security/Version Updates (no `.github/dependabot.yml` present in workspace)
  - Secret Scanning & Push Protection
  - CodeQL / Code Scanning

---

## 14. Firebase Rules Deployment & Production Parity Status

- **Container Status**: **BLOCKED / NEEDS REVIEW** — `.git` is absent and Firebase CLI is not authenticated in this container, so live `prime-housing-72330` rules could not be read or deployed directly from here, and production parity is unconfirmed without operator deployment.
- **Required Deployment Command** (after authenticating with `firebase login` on `prime-housing-72330`):
  `firebase deploy --only firestore:rules,storage`

---

## 15. Verification Results & Command Evidence

| Check | Command | Result | Details |
|---|---|---|---|
| TypeScript Type Check (`lint_applet`) | `npm run lint` (`tsc --noEmit`) | **PASS** | Verified with final co-executed `compile_applet` & `lint_applet` |
| Security & Service Unit Suite | `npm test` | **PASS (41/41)** | 5 test files (`securityAudit.test.ts` 9/9, `backendServices.test.ts` 15/15, `amenityImageResolver.test.ts` 7/7, `filters.test.ts` 6/6, `build.test.ts` 4/4) |
| Production SPA Build | `npx vite build` | **PASS** | 1,750 modules transformed in 1.50s (`dist/index.html`, `dist/assets/index-DvZ5WVhn.js` 431.65 kB gzip) |
| Production Bundle Secret / gRPC Scan | `grep -rnE '@grpc/grpc-js\|BEGIN PRIVATE KEY\|service_account\|chatgpt-sidebar' dist/assets/*.js` | **PASS** | `CLEAN_DIST_BUNDLE` (zero matches) |
| Firebase Emulator Rules Suite (Local) | `npm run test:rules` | **BLOCKED (Local)** | `Error: Could not spawn java -version. Please make sure Java is installed and on your system PATH.` Executed in CI via `.github/workflows/test.yml` (Java 21). |
| Production `npm audit` | `npm audit --omit=dev` / `npm audit` | **NEEDS REVIEW** | 4 prod high (`@grpc/grpc-js` Node-only, excluded from SPA bundle); 18 total (down from 19 after `esbuild@0.28.2` patch) |

---

## 16. Operator Action Checklist Before Full Production Sign-Off

1. **Deploy Updated Firebase Rules**: Authenticate and run `firebase deploy --only firestore:rules,storage` on project `prime-housing-72330`, and confirm CI `.github/workflows/test.yml` passes `npm run test:rules` under Java 21.
2. **Activate Firebase App Check (`SEC-09`)**: Register `https://primehousing.co.in` with reCAPTCHA v3 in Firebase Console App Check, inject `VITE_FIREBASE_APP_CHECK_SITE_KEY` into the build environment, verify valid tokens in Console, and then enforce App Check on Firestore & Storage.
3. **Configure Edge HTTP Security Headers**: Proxy `primehousing.co.in` via Cloudflare (or equivalent CDN) and add the Transform Rule headers in Section 12 (start CSP in Report-Only mode, then promote to enforcing).
4. **Verify GitHub Repository Security Settings**: Confirm Private Vulnerability Reporting, Dependabot alerts, Secret Scanning with Push Protection, and CodeQL/Dependabot updates under repository **Settings -> Code security and analysis**.
