# Security Summary

**Reviewed Files**: 68
**Issues Resolved**: 13

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Dynamic URL, Image & Contact Link Handling | `src/components/ProjectDetailsTemplate.tsx`, `src/components/ProjectFormModal.tsx`, `src/components/PropertyFormModal.tsx`, `src/components/ResilientImage.tsx`, `src/components/PublicLayout.tsx`, `src/pages/public/HomePage.tsx`, `src/pages/public/ContactPage.tsx`, `src/pages/admin/AdminEnquiriesPage.tsx`, `src/pages/admin/AdminSubmissionsPage.tsx` | Multiple | External document, map, lightbox, amenity/gallery/form image previews, `tel:`, and `mailto:` links were rendered directly without full protocol/backslash/origin sanitization. | High | Fixed | Added `src/utils/urlSecurity.ts` (`sanitizeSafeUrl`, `sanitizeImageUrl`, `sanitizeCssBackgroundUrl`, `sanitizeTelHref`, `sanitizeMailtoHref`) rejecting backslashes/control chars/unsafe schemes, and enforced it across all dynamic links, `<img>` previews, lightboxes, and hero CSS backgrounds. |
| Staff PII Update Scope | `firestore.rules` | 201, 228, 286 | Staff updates on `inquiries`, `contactMessages`, and `sellerSubmissions` allowed modifying any field in the document, including customer phone numbers, emails, names, messages, and consent flags. | High | Fixed | Restricted `update` rules with `affectedKeys().hasOnly(...)`, valid status enums, bounded notes length, and server timestamp validation so visitor/landowner PII is immutable after creation. |
| Storage Public Folder Enumeration | `storage.rules`, `tests/storage.rules.test.ts` | 83, 92 | `/properties/{propertyId}/{fileName}` and `/projects/{projectId}/{folderCategory}/{fileName}` used `allow read: if true;`, permitting unauthenticated `listAll()` enumeration of uploaded filenames. | Medium | Fixed | Replaced `allow read: if true;` with `allow get: if true; allow list: if isStaff();` so published asset downloads work while directory listing requires staff auth. |
| Admin Post-Login Redirect Validation | `src/pages/admin/AdminLoginPage.tsx` | 15 | Post-login navigation used `location.state.from` directly without validating that the target remained within `/admin`. | Medium | Fixed | Added `sanitizeAdminRedirectPath` to ensure redirects strictly target `/admin` routes and default safely otherwise. |
| Seller Image URL Filtering & Upload Cap | `src/services/sellerService.js` | 31, 62 | `createSellerSubmission` only checked `!url.startsWith('data:')` on pre-supplied image URLs and did not check email format or cap uploaded file count before looping. | Medium | Fixed | Added upfront email validation, capped uploads at 10 files, and filtered pre-supplied image URLs through `sanitizeSafeUrl`. |
| Contact & Public Email Validation | `src/utils/validation.ts`, `src/services/contactService.js`, `src/services/inquiryService.js`, `firestore.rules` | Multiple | Optional and mandatory email inputs lacked unified local/domain/dot/TLD validation between client forms, services, and security rules. | Low | Fixed | Centralized strict email checks (`isStrictEmailFormat`, `validateEmail`) across all forms/services and tightened `isValidOptionalEmail()` in `firestore.rules` to reject consecutive/leading/trailing dots and missing multi-letter TLDs. |
| Admin Registry Input, Duplicate & Role Safeguards | `src/admin/services/adminUserService.js`, `src/components/AdminPermissionsOverviewModal.tsx`, `firestore.rules` | 129 / 115 / 320 | `upsertAdminRegistryMember`, the Admin Registry modal, and `admins/{uid}` rules lacked normalized-email duplicate checks across UIDs, explicit create-vs-edit UID locking, and protection against removing or demoting the last active `super_admin`. | Medium | Fixed | Added unique UID validation, normalized lowercase email duplicate checks, explicit Edit vs Add flow locking UID, self-deletion and last-active `super_admin` guards in code and `firestore.rules`, and strict role allowlist checks. |
| Duplicate Submit Prevention & Audit Map Bounds | `src/components/EnquiryModal.tsx`, `src/pages/public/PropertyDetailsPage.tsx`, `src/pages/public/ContactPage.tsx`, `src/pages/public/SubmitLandPage.tsx`, `src/components/ProjectDetailsTemplate.tsx`, `src/pages/admin/*.tsx`, `firestore.rules` | Multiple / 349 | Public and admin forms relied only on async React state for double-submit prevention, and `adminLogs.details` accepted unbounded map sizes. | Low | Fixed | Added synchronous `useRef` submit locks across all public and admin forms and bounded `adminLogs.details` to at most 10 keys in `firestore.rules`. |
| Conditional Firebase App Check & Dev Build Patch | `src/firebase.js`, `.env.example`, `package.json` | 30 / 41 | Firebase App Check was not wired for production reCAPTCHA v3 activation, and `esbuild` `0.27.7` carried a low-severity dev-server advisory. | Low | Fixed | Added conditional `initializeAppCheck` (`ReCaptchaV3Provider`) gated on `VITE_FIREBASE_APP_CHECK_SITE_KEY` and upgraded `esbuild` to `^0.28.2`. |
| Admin Login Account Enumeration | `src/admin/utils/adminAuthVerification.ts` | 57 | `auth/user-not-found` and `auth/wrong-password` returned distinct login error messages, revealing registered administrator emails. | Medium | Fixed | Mapped `auth/user-not-found`, `auth/wrong-password`, and `auth/invalid-credential` to a single generic invalid-credentials message. |
| Claim vs. Admin Registry Role Consistency | `src/admin/utils/adminAuthVerification.ts`, `src/admin/context/AdminAuthContext.tsx`, `firestore.rules`, `storage.rules` | Multiple | When Firebase Auth custom claims and `admins/{uid}` disagreed, or unexpected Firestore errors occurred, authorization could trust a stale source. | High | Fixed | Enforced fail-closed `evaluateAdminAuthorization` and server `roleRank()` rules rejecting claim-vs-doc role conflicts, UID/email mismatches, deactivated flags (`active == false`), and unexpected Firestore verification errors. |
| Cross-Tab Logout & Stale Admin Session Sync | `src/admin/context/AdminAuthContext.tsx`, `src/admin/utils/RequireAdmin.tsx`, `src/pages/admin/AdminProjectsPage.tsx` | Multiple | Signing out or revoking admin access in one tab left open tabs authorized until full reload, and `?new=1` could open the project creation modal before UI action gating. | Medium | Fixed | Added cross-tab `localStorage` logout broadcast (`ADMIN_LOGOUT_STORAGE_KEY`), throttled focus/visibility token-and-registry re-verification, `uid` match checks in `RequireAdmin`, and `canCreateProject` gating on `?new=1`. |
| Comprehensive Form & Query Filter Hardening | `src/utils/validation.ts`, `src/pages/public/*.tsx`, `src/pages/admin/*.tsx`, `src/components/*.tsx` | Multiple | Multiple public/admin forms and numeric search filters relied solely on native browser bubbles, truncated invalid phone strings, or lacked inline field errors and range checks. | Medium | Fixed | Standardized `noValidate`, `onBlur` + `onSubmit` validation, strict Indian mobile checks refusing embedded letters/symbols, numeric price/area range validation, allowlisted `?availability=`/`?sort=` params, accessible inline errors, and focus-on-first-invalid behavior. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firebase Client Config & App Check | `src/firebase.js` | Uses standard public Firebase Web App config (`VITE_FIREBASE_*`); contains no Admin SDK private keys; conditionally activates App Check when `VITE_FIREBASE_APP_CHECK_SITE_KEY` is supplied. |
| Public vs Private Firestore Access | `firestore.rules` | Denies all public reads on `inquiries`, `contactMessages`, `sellerSubmissions`, `users`, `admins`, and `adminLogs`; restricts `properties`, `projects`, `locations`, and `insights` reads to published/active records only. |
| Staff & Super Admin Boundaries | `firestore.rules`, `storage.rules` | Enforces deactivated-admin blocking (`active == false`), claim-vs-doc conflict rejection, immutable append-only `adminLogs` bound to caller `auth.uid`, `super_admin`-only access on `admins/{uid}` and locked projects, and role hierarchy checks across Storage paths. |
| Storage Upload Constraints | `storage.rules`, `src/services/storageService.js` | Limits anonymous `sellerSubmissions/{submissionId}/{fileName}` uploads to `create` only, image MIME types (`jpeg`, `png`, `webp`), and 5 MB max size, with zero public read or list access; restricts `list` on `properties/` and `projects/` to staff. |
| Production Build, Headers & Rules Sync | `firestore.rules`, `storage.rules`, `.github/workflows/deploy.yml` | Production rules deployment (`firebase deploy --only firestore:rules,storage`), Firebase Console App Check enforcement, and CDN/Cloudflare HTTP security headers remain pending operator rollout steps (`Needs Review`). |

## PoC Verification

### 1. Unsafe Protocol Injection in Project Links & Images
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Dynamic URL Binding |
| Impact | High |
| Affected File | `src/components/ProjectDetailsTemplate.tsx`, `src/components/ResilientImage.tsx` |
| Test Scenario | Supply `javascript:alert(1)` as `routeMap.googleMapsUrl`, `brochure.url`, or `ResilientImage` `src`, and `data:image/svg+xml;base64,PHN2Zz4=` as an image URL. |

#### How It Was Fixed
Added `sanitizeSafeUrl`, `sanitizeImageUrl`, and `sanitizeCssBackgroundUrl` in `src/utils/urlSecurity.ts` and applied them before rendering dynamic `href`, `src`, lightbox, and CSS `backgroundImage` values.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Test payload `javascript:alert(1)` enters `ProjectDetailsTemplate` (`googleMapsUrl` / `brochure.url`) or `ResilientImage` (`src`). | Input reaches URL sanitizer |
| 2 | Reaches `sanitizeSafeUrl` / `sanitizeImageUrl` in `src/utils/urlSecurity.ts`. `new URL(...)` detects `protocol === 'javascript:'`, which is not in `['https:', 'http:']`. | Returns empty string `''` |
| 3 | Component checks truthiness of sanitized output and omits the clickable link / falls back to placeholder tile. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unsafe URL schemes and SVG data URIs are stripped before reaching DOM link or image attributes.

### 2. Staff Tampering With Customer PII in Firestore
#### Summary
| Field | Value |
|---|---|
| Issue Type | Overly Broad Database Update Permission |
| Impact | High |
| Affected File | `firestore.rules` |
| Test Scenario | Authenticated `support` or `admin` user attempts `db.doc('inquiries/inq-1').update({ phone: '9999999999', message: 'Altered' })` or `db.doc('sellerSubmissions/sub-1').update({ sellerPhone: '9999999999' })`. |

#### How It Was Fixed
Replaced unrestricted `allow update: if isStaff()` on `inquiries`, `contactMessages`, and `sellerSubmissions` with `request.resource.data.diff(resource.data).affectedKeys().hasOnly(...)` checks plus status enum and timestamp validation.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Staff update request modifying `phone` or `sellerPhone` arrives at Firestore security evaluation. | Reaches collection `allow update` rule |
| 2 | `request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'adminNotes', 'updatedAt'])` evaluates `false` because `phone` is outside the allowlist. | Permission check fails |
| 3 | Firestore rejects the write with `permission-denied`, while legitimate triage updates (`status`, `adminNotes`, `updatedAt`) still succeed. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Customer and landowner contact details remain immutable after intake while staff follow-up workflows stay intact.

### 3. Open Redirect via Admin Login Navigation State
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Redirect Path |
| Impact | Medium |
| Affected File | `src/pages/admin/AdminLoginPage.tsx` |
| Test Scenario | Router navigation passes `state: { from: 'https://evil.example/phish' }` or `state: { from: '//evil.example' }` to `/admin/login`. |

#### How It Was Fixed
Passed `(location.state as { from?: string } | null)?.from` through `sanitizeAdminRedirectPath` in `src/utils/urlSecurity.ts`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | External or protocol-relative `state.from` value enters `AdminLoginPage`. | Reaches `sanitizeAdminRedirectPath` |
| 2 | Checks `trimmed.startsWith('//')`, backslashes, and strict `/admin` prefix (`'/admin'`, `'/admin/'`, `'/admin?'`, `'/admin#'`). | Rejects external target and returns `'/admin'` |
| 3 | `navigate(redirectTo, { replace: true })` routes strictly to `/admin`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Post-login administrator redirects are confined to internal `/admin` routes.

### 4. Admin Login Account Enumeration & Claim-vs-Registry Conflict Handling
#### Summary
| Field | Value |
|---|---|
| Issue Type | Account Enumeration & Split-Brain Role Verification |
| Impact | High |
| Affected File | `src/admin/utils/adminAuthVerification.ts`, `src/admin/context/AdminAuthContext.tsx`, `firestore.rules`, `storage.rules` |
| Test Scenario | Attempt login with `auth/user-not-found` vs `auth/wrong-password`, or sign in with `admin` custom claim while `admins/{uid}` specifies `support` or `active: false`. |

#### How It Was Fixed
Mapped authentication credential errors to one generic message (`GENERIC_CREDENTIAL_ERROR`), and enforced fail-closed conflict/status verification in both `evaluateAdminAuthorization` and Firestore/Storage security rules (`isAdminDocValid`, `roleRank()`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `mapAuthErrorMessage` receives `auth/user-not-found` or `auth/wrong-password`. | Returns identical generic credential error string |
| 2 | `evaluateAdminAuthorization` and Firestore/Storage `roleRank()` inspect both custom claims and `admins/{uid}` when both exist. | Detects role rank disagreement or `active == false` |
| 3 | Client context revokes local authorization and signs out; security rules evaluate rank `0` and reject the operation. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Login failures no longer reveal registered administrator emails, and conflicting or deactivated privileges fail closed across UI and rules.

