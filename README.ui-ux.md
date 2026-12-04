# PRIME HOUSING & PROPERTIES — UI & UX Design System Specification

Comprehensive UI, UX, colour system, typography, layout, component, and page architecture documentation for **PRIME HOUSING & PROPERTIES** (`https://primehousing.co.in`).

---

## Table of Contents

1. [Brand Identity & Official Contact Standards](#1-brand-identity--official-contact-standards)
2. [Official Colour System & Distribution Ratio](#2-official-colour-system--distribution-ratio)
3. [Typography & Visual Hierarchy](#3-typography--visual-hierarchy)
4. [Global Layout, Width & Responsive Grid System](#4-global-layout-width--responsive-grid-system)
5. [Navigation Chrome, Floating Utilities & Three-Column Footer](#5-navigation-chrome-floating-utilities--three-column-footer)
6. [Buttons, Cards, Badges, Forms & Modals](#6-buttons-cards-badges-forms--modals)
7. [Public Website Pages & User Flows](#7-public-website-pages--user-flows)
8. [Admin Portal UI & Operations UX](#8-admin-portal-ui--operations-ux)
9. [UX Patterns, Accessibility & Validation Rules](#9-ux-patterns-accessibility--validation-rules)

---

## 1. Brand Identity & Official Contact Standards

| Attribute | Official Value | Notes |
| :--- | :--- | :--- |
| **Company Name** | `PRIME HOUSING & PROPERTIES` | Compact header/login mark uses `PRIME HOUSING` |
| **Tagline** | `Trusted Real Estate & Land Advisory` | Editable in Admin CMS (`websiteContent/main`) |
| **Primary Domain** | `https://primehousing.co.in` | Used in OpenGraph & canonical metadata |
| **Official Logo** | Preserved original PRIME HOUSING logo (`logo.png`) | Placed inside a white container (`bg-white rounded-md p-1.5`) when rendered on dark `#0C2D6B` backgrounds |
| **Favicons** | `/favicon.ico`, `/favicon.svg` | Configured in `index.html` |
| **Official Address** | `13, Opp. Government Hospital, Alagesan Nagar, Chengalpattu, Tamil Nadu 603001.` | Links directly to Google Maps search in the footer |
| **Official Phone** | `+91 90424 61234` | `tel:+919042461234` via `sanitizeTelHref` |
| **Official Email** | `senthilprimehousing@gmail.com` | `mailto:senthilprimehousing@gmail.com` via `sanitizeMailtoHref` |
| **Official WhatsApp** | `+91 90424 61234` | Direct link `https://wa.me/919042461234` |
| **Instagram** | `@primehousing.properties` | `https://www.instagram.com/primehousing.properties` |
| **Facebook** | `primehousingproperties` | `https://www.facebook.com/primehousingproperties` |
| **Office Hours** | `Mon – Sat: 9:00 AM – 7:00 PM` | Displayed on Contact page & editable via CMS |

> **Legacy Contact Protection (`src/services/publicSiteContent.js` & `src/services/projectService.js`):**
> `resolveContactAddress`, `resolveContactEmail`, and `resolveContactPhone` automatically detect legacy/stale Firestore contact values (including `98400 40327`, `primehosuing@gamil.com`, and `Chennai & South India`) and resolve them to the official details above without losing admin editability for future custom values.

---

## 2. Official Colour System & Distribution Ratio

The platform follows a disciplined real estate palette built in `src/index.css` (`:root` + Tailwind v4 `@theme`).

### Visual Balance Rule (60 / 25 / 10 / 5)

| Share | Colour Group | Role in UI |
| :--- | :--- | :--- |
| **60%** | **Light Cream (`#FFF8F1`) & Off White (`#FFFFFF`)** | Page canvas, alternating content sections, property cards, search panels, forms, modals, and admin workspace surfaces |
| **25%** | **Navy Blue (`#0C2D6B` / `#071A40`)** | Sticky active navigation, section headings (`h2`), primary action buttons, hero overlays, promotional banners, project dark sections, and full-width footer |
| **10%** | **Amber Orange (`#F47C1C`)** | Primary conversion CTA (`Sell Your Plots`), featured listing badges, price highlight accents, dark-surface eyebrows, and footer icons |
| **5%** | **Royal Teal (`#0F766E`)** | Property category badges, supporting icons, eyebrow labels, quick-budget active chips, verification checkmarks, and "View all" links |

### Complete Colour Token Reference

#### Primary Brand — Navy Blue

| Token (`src/index.css`) | HEX | Usage |
| :--- | :--- | :--- |
| `--brand-primary` / `--color-brand-navy` | `#0C2D6B` | Main headings, active nav border/text, primary buttons, footer background, hero gradient, CTA banners, active admin sidebar pill |
| `--color-brand-navy-hover` | `#092252` | Primary Navy button hover state, card title hover |
| `--color-brand-navy-deep` | `#071A40` | Hero overlay anchor gradient, Project Details dark showcase sections, Admin Login backdrop, modal/drawer backdrop overlay (`#071A40/60`) |
| `--color-brand-navy-surface` | `#163D85` | Footer top border divider, secondary dark button hover inside preview bars |
| `--color-brand-navy-tint` | `#EEF3FA` | Property image fallback surface, admin sidebar hover fill, outline button hover fill |

#### Secondary Accent — Amber Orange

| Token (`src/index.css`) | HEX | Usage |
| :--- | :--- | :--- |
| `--brand-orange` / `--color-brand-orange` | `#F47C1C` | Header/Hero/Banner `Sell Your Plots` CTA buttons, `Featured` card badge, hero/footer/banner uppercase eyebrows, footer contact icons, dark-mode focus outline |
| `--color-brand-orange-hover` | `#DF6B0E` | Amber Orange CTA hover state |
| `--color-brand-orange-tint` | `#FEF3E9` | Price pill background inside `PropertyCard` and `EnquiryModal` (with `border-[#F47C1C]/35`) |
| *Price Highlight Ink* | `#9A3412` | High-contrast warm rust/amber text on `#FEF3E9` price pills (ensures WCAG contrast) |

#### Supporting Accent — Royal Teal

| Token (`src/index.css`) | HEX | Usage |
| :--- | :--- | :--- |
| `--brand-teal` / `--color-brand-teal` | `#0F766E` | Section eyebrows (`Curated Portfolio`, `Regional Coverage`), property category pills, location/plot icons, selected Quick Budget chip, success checkmarks, admin "View Public Website" & "View all" links |
| `--color-brand-teal-hover` | `#0B5C55` | Supporting Teal hover state |
| `--color-brand-teal-tint` | `#EBF7F5` | Property category badge fill, nested dropdown hover fill, confirmation notice background, Admin Portal badge tint |

#### Neutral Surfaces, Borders & Slate Ink

| Token (`src/index.css`) | HEX | Usage |
| :--- | :--- | :--- |
| `--background` / `--color-canvas` | `#FFF8F1` | Global page background, form field background in search panel, nested card surfaces on white bands |
| `--surface` / `--color-surface` | `#FFFFFF` | Cards, forms, sticky header (`#FFFFFF/95`), modals, admin sidebar, alternating full-width sections |
| `--text-primary` / `--color-ink` | `#1F2937` | Body copy, primary Slate text, **mandatory text colour on Amber Orange (`#F47C1C`) buttons/badges**, form values |
| `--color-ink-secondary` | `#374151` | Form field labels, navigation links, card metadata rows, secondary cancel buttons |
| `--color-ink-muted` | `#4B5563` | Helper copy, descriptions, count labels, footer/breadcrumb metadata |
| `--color-border-subtle` | `#E7E0D8` | Card borders, section dividers (`border-y`), header/footer borders, table hairlines |
| `--color-border-input` | `#D1C9BF` | Standard form input borders (`border-[#D1C9BF] focus:border-[#0C2D6B]`) |
| *Dark-Surface Body Ink* | `#E2E8F0` / `#CBD5E1` / `#94A3B8` | Subheadlines, footer contact links (`#CBD5E1` -> `#FFFFFF` hover), copyright bar (`#94A3B8`) |

#### Semantic, Status & Social Brand Colours

| Category | Values | Usage |
| :--- | :--- | :--- |
| **Error / Destructive** | `text-red-600` (`#DC2626`), `text-red-700` (`#B91C1C`), `bg-red-50`, `border-red-200` / `border-red-500` | Required asterisks, inline field validation errors, alert banners, destructive confirm dialogs, Admin Sign Out |
| **Warning / Pending** | `text-[#B45309]` | Pending landowner submission metric tone in Admin Dashboard |
| **WhatsApp (`SocialSidebar`)** | `#25D366` (`hover:bg-[#25D366]/10`) | Floating right-side quick chat button |
| **Facebook (`SocialSidebar`)** | `#1877F2` (`hover:bg-[#1877F2]/10`) | Floating right-side Facebook link |
| **Instagram (`SocialSidebar`)** | `#E4405F` (`hover:bg-[#E4405F]/10`) | Floating right-side Instagram link |

---

## 3. Typography & Visual Hierarchy

Fonts are loaded via Google Fonts in `index.html` and mapped in `src/index.css`:

| Role | CSS Variable / Class | Font Stack | Weights | Applied To |
| :--- | :--- | :--- | :--- | :--- |
| **Display Serif** | `--font-display` / `.font-display` | `"Fraunces", Georgia, serif` | 500–700 | `h1`, `h2`, modal titles, Admin wordmark, Footer company title |
| **UI & Body Sans** | `--font-sans` | `"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif` | 400–700 | Default `html` body copy, navigation, buttons, forms, property metadata |
| **Monospace** | `--font-mono` / `font-mono` | `"JetBrains Mono", ui-monospace, monospace` | 400–600 | Reference IDs (`propertyRef`, `enquiryRef`), project slugs |
| **Numeric Tabular** | `.tabular-nums` | `font-variant-numeric: tabular-nums` | — | Currency prices, plot sizes, counts, phone numbers, metrics |

### Typical Page Type Scale

- **Hero Headline (`h1`)**: `text-4xl sm:text-5xl lg:text-[3.5rem]`, `font-medium`, `leading-[1.08]`, `tracking-tight`.
- **Inner Page `h1`**: `text-3xl sm:text-4xl lg:text-5xl` (About) or `text-3xl sm:text-4xl` (Contact / Properties / Submit Land).
- **Section Heading (`h2`)**: `text-3xl font-medium text-[#0C2D6B] tracking-tight`.
- **Admin Page `h1`**: `text-2xl sm:text-3xl font-medium text-[#1F2937]`.
- **Section Eyebrow**:
  - On light canvas: `text-xs font-medium text-[#0F766E]`.
  - On dark Navy canvas: `text-xs font-semibold tracking-wider uppercase text-[#F47C1C]`.
- **Body Copy**: `text-sm` (`14px`) to `text-base` (`16px`), `leading-relaxed`.

---

## 4. Global Layout, Width & Responsive Grid System

Defined in `src/index.css` to eliminate excess horizontal margins while preserving balanced readability across ultra-wide monitors:

```css
.full-width-section {
  width: 100%;
  max-width: none;
}

.page-container {
  width: calc(100% - 32px);
  max-width: 1440px;
  margin-inline: auto;
}
```

### Container Gutter Breakpoints

| Viewport Width | `.page-container` Width | `.footer-container` Width | Horizontal Side Margin (Each Side) |
| :--- | :--- | :--- | :--- |
| `< 768px` (Mobile) | `calc(100% - 32px)` | `min(100% - 32px, 1440px)` | `16px` |
| `768px – 1023px` (Tablet) | `calc(100% - 48px)` | `min(100% - 48px, 1440px)` | `24px` |
| `1024px – 1440px` (Desktop) | `calc(100% - 64px)` | `min(100% - 64px, 1440px)` | `32px` |
| `>= 1441px` (Wide Desktop) | `calc(100% - 80px)` capped at `1440px` | `min(100% - 80px, 1440px)` | `>= 40px` centered |

### Grid & Spacing Standards

- **Property Card Grids**: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`.
- **Section Vertical Padding**: `py-16 lg:py-20` (Public sections), `py-16 sm:py-[90px]` (Project Showcase template bands).
- **Split Asymmetric Grids**: `lg:grid-cols-12` (`5/7` for Popular Locations + Categories, About intro, and Contact page; `8/4` for Property Details + sticky Enquiry Sidebar).
- **Admin Workspace Container**: Fixed `260px` sidebar (`lg+`) + fluid content area capped at `max-w-[1440px]` with `px-4 sm:px-6 lg:px-8 py-6 lg:py-8`.

---

## 5. Navigation Chrome, Floating Utilities & Three-Column Footer

### A. Sticky Header (`src/components/PublicLayout.tsx`)

- **Height & Surface**: `h-[92px] sm:h-[120px]`, `sticky top-0 z-40`, `bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E7E0D8]`.
- **Three-Zone Architecture**:
  1. **Left Zone — Brand Logo**: `w-[132px] sm:w-[180px]` linking to `/`.
  2. **Center Zone — Desktop Navigation (`md:flex gap-7`)**:
     - `Home` (`/`)
     - `Properties` (`/properties`) with hover & click chevron dropdown (`w-56`) containing:
       - `Projects` — nested flyout (`w-64`, `max-h-80 overflow-y-auto`) dynamically populated with all published projects (`/projects/:slug`).
       - `Resale Plots` (`/properties`).
     - `About Us` (`/about`)
     - `Contact Us` (`/contact`)
     - Active state: `text-[#0C2D6B] border-b-2 border-[#0C2D6B]`; inactive: `text-[#374151] hover:text-[#0C2D6B]`.
  3. **Right Zone — Primary Action & Mobile Toggle**:
     - `Sell Your Plots` button (`hidden sm:inline-flex`, `bg-[#F47C1C] hover:bg-[#DF6B0E] text-[#1F2937] font-semibold`).
     - Mobile Hamburger button (`md:hidden`) opening a scrollable drawer (`max-h-[80vh]`) with expandable `Properties` -> `Projects` accordion.

### B. Floating `SocialSidebar` (`src/components/SocialSidebar.tsx`)

- **Position**: `fixed right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-40`.
- **Surface**: White vertical pill container (`bg-white border border-[#E7E0D8] rounded-2xl p-1.5 shadow-[0_10px_28px_-6px_rgba(31,41,55,0.18)]`).
- **Buttons**: `w-9 h-9 sm:w-10 sm:h-10 rounded-xl` links for **WhatsApp**, **Facebook**, and **Instagram**.

### C. Official Three-Column Footer (`src/components/PublicLayout.tsx` + `src/index.css`)

- **Full-Width Surface**: `.site-footer bg-[#0C2D6B] text-[#E2E8F0] border-t border-[#163D85]`, `padding: 56px 0 24px`.
- **Responsive Column Grid (`.footer-grid`)**:
  - Mobile (`< 768px`): `1fr`, `gap: 32px` (stacked vertically).
  - Tablet (`768px – 1023px`): `repeat(2, minmax(0, 1fr))`, `gap: 36px`.
  - Desktop (`>= 1024px`): `1.3fr 1fr 0.8fr`, `gap: 48px`.
- **Column Structure**:
  1. **Column 1 — PRIME HOUSING & PROPERTIES**: Logo in white badge (`h-11 sm:h-12 bg-white rounded-md p-1.5`) + `PRIME HOUSING & PROPERTIES` serif heading + clickable Google Maps address (`MapPin` in `#F47C1C`).
  2. **Column 2 — Contact Us**: Vertical stack of interactive links with `#F47C1C` icons:
     - Phone (`+91 90424 61234`, `tel:`)
     - Email (`senthilprimehousing@gmail.com`, `mailto:`)
     - WhatsApp (`+91 90424 61234`, `https://wa.me/919042461234`)
  3. **Column 3 — Follow Us**: Horizontal row of `w-10 h-10 rounded-full bg-white/10 text-white hover:bg-[#F47C1C] hover:text-[#1F2937]` icon buttons for **Instagram** and **Facebook**.
- **Bottom Legal Bar**: Top border `border-white/15`, copyright `© {year} PRIME HOUSING. All rights reserved.` on the left, and `Sell Your Plots` (`/submit-land`) on the right.

---

## 6. Buttons, Cards, Badges, Forms & Modals

### Button Hierarchy

| Variant | Classes | Visual Treatment | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Brand** | `bg-[#0C2D6B] hover:bg-[#092252] text-white font-semibold rounded-lg` | Solid Navy Blue | Search submit, Enquire CTA, form submissions, Admin primary actions |
| **Promotional CTA** | `bg-[#F47C1C] hover:bg-[#DF6B0E] text-[#1F2937] font-semibold rounded-lg` | Solid Amber Orange + Slate ink | `Sell Your Plots`, hero/banner high-priority conversions |
| **Secondary Outline** | `bg-white border border-[#0C2D6B] text-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg` | White surface, Navy stroke | `Details`, `Read Our Story`, secondary navigation actions |
| **Dark-Surface Ghost** | `text-white border border-white/35 hover:bg-white/10 rounded-lg` | Translucent outline | `Contact Our Team` / `Contact Us` on `#0C2D6B` banners |
| **Dark-Surface Inverted** | `bg-white hover:bg-[#EEF3FA] text-[#0C2D6B] font-semibold rounded-lg` | Crisp white on Navy | `Explore Properties` in hero |
| **Destructive** | `bg-red-600 hover:bg-red-700 text-white rounded-lg` | Red warning action | Delete confirmations in `ConfirmDialog` |

### `PropertyCard` Component (`src/components/PropertyCard.tsx`)

- **Container**: `bg-white border border-[#E7E0D8] rounded-xl overflow-hidden hover:border-[#0C2D6B]/45 hover:shadow-md transition-all`.
- **Media Header**: `aspect-[4/3] bg-[#EEF3FA]` with `ResilientImage` (`group-hover:scale-[1.03]`).
  - Top-left overlay badge: `Sold` (`bg-[#0C2D6B]/92 text-white`) or `Featured` (`bg-[#F47C1C] text-[#1F2937]`).
- **Body**:
  - Title (`text-[17px] font-semibold text-[#0C2D6B] line-clamp-2`).
  - Metadata row 1: Teal `MapPin` + truncated location.
  - Metadata row 2: Custom Teal `PlotSizeIcon` + formatted `tabular-nums` area + subtle dot + Teal pill badge (`bg-[#EBF7F5] text-[#0F766E]`) for `propertyType`.
- **Card Footer (`border-t border-[#E7E0D8]`)**:
  - Left: Amber-tinted price badge (`bg-[#FEF3E9] border-[#F47C1C]/35 text-[#9A3412] font-bold tabular-nums`).
  - Right: `Details` (outline) + `Enquire` (solid Navy, hidden when `status === 'sold'`).

### Form & Modal Standards

- **Inputs**: `bg-white` or `bg-[#FFF8F1]`, `border border-[#D1C9BF]` (or `#E7E0D8`), `rounded-lg`, focus `border-[#0C2D6B]`, error `border-red-500` with `aria-invalid` and `aria-describedby`.
- **Modals (`EnquiryModal`, `ConfirmDialog`, `PropertyFormModal`, `ProjectFormModal`, Permission Modals)**:
  - Backdrop: `fixed inset-0 z-50 bg-[#071A40]/60` (with `backdrop-blur-xs` on `EnquiryModal`).
  - Panel: `bg-white border border-[#E7E0D8] rounded-xl shadow-xl`.

---

## 7. Public Website Pages & User Flows

| Route | Component | Layout & UX Architecture |
| :--- | :--- | :--- |
| `/` | `HomePage.tsx` | **1. Full-Bleed Hero + Integrated Search Panel:** Panoramic `heroEstateImg` behind deep Navy directional scrim (`from-[#071A40]/92 via-[#0C2D6B]/75 to-[#0C2D6B]/50`), Amber tagline, Display H1, `Explore Properties` & `Sell Your Plots` CTAs, plus floating white search bar (Keyword/Ref ID, Location, Category, expandable Advanced Filters for Min/Max Price, Min/Max Area, Availability, Sort, and Teal Quick Budget presets).<br>**2. Featured Properties (`#FFF8F1`):** 4-column card grid + loading pulse skeletons.<br>**3. Regional Coverage & Classifications (`#FFFFFF`):** 5/7 split with interactive `Popular Locations` list (plot counts) and `Property Categories` 2-col cards.<br>**4. Latest Verified Listings (`#FFF8F1`):** 4 newest published listings.<br>**5. About & Why Choose Us (`#FFFFFF`):** 5/7 editorial intro + 4-column feature cards.<br>**6. Landowner CTA Banner (`#0C2D6B`):** Promotional banner driving to `/submit-land` & `/contact`. |
| `/properties` | `PropertiesPage.tsx` | URL-parameter-driven catalog (`q`, `location`, `type`, `availability`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `sort`, `page`), live result counts, active filter clear chips, 8 listings per page pagination, and inline `EnquiryModal` trigger. |
| `/properties/:id` | `PropertyDetailsPage.tsx` | Multi-image showcase gallery, property reference badge (`font-mono`), location & zoning specs grid, approval/road highlights, and sticky `lg:col-span-4` direct buyer enquiry form (`#enquiry-form`). |
| `/projects/:slug` | `ProjectDetailsPage.tsx` / `ProjectDetailsTemplate.tsx` | Dedicated dynamic layout project microsite (e.g., `/projects/thangaraj-city`). Optional sticky Admin Preview bar (`#071A40`), hero with Plot View CTA, horizontal section anchor bar (`Overview`, `Amenities`, `Pricing`, `Location & Map`, `Layout & Docs`, `Gallery`, `Enquiry`), alternating `white`, `#FFF8F1`, and `#071A40` bands, categorized nearby places, downloadable plans/brochures, lightbox/gallery, and project-specific enquiry form. |
| `/submit-land` | `SubmitLandPage.tsx` | Private landowner submission workflow with 10-digit Indian mobile validation, property dimensions & expected price inputs, approval/road metadata, consent checkbox, privacy reassurance strip, and generated submission reference confirmation. |
| `/about` | `AboutPage.tsx` | White editorial header, Advisory & Verification Services (2-col), Core Values (3-col `#FFF8F1` cards on white band), Why Customers Choose Us (4-col), and bottom Navy CTA banner. |
| `/contact` | `ContactPage.tsx` | 5/7 split layout pairing the official Office Details card (Address, `tel:` Phone, `mailto:` Email, Office Hours with `#0F766E` icons) with a validated visitor enquiry form (`#EBF7F5` confirmation state). |

---

## 8. Admin Portal UI & Operations UX

Protected by `AdminGuard.tsx` and wrapped in `AdminLayout.tsx` (`#FFF8F1` workspace + sticky `260px` white sidebar + mobile drawer + breadcrumb top bar).

| Route | Component | Key UI & UX Capabilities |
| :--- | :--- | :--- |
| `/admin/login` | `AdminLoginPage.tsx` | Centered white auth card on full-bleed `#071A40` backdrop, return link to public site, Teal `Administrator Portal` badge, Firebase email/password login (no public registration). |
| `/admin` | `AdminDashboardPage.tsx` | Quick-action toolbar, 10 `tabular-nums` metric cards (`Total/Published Projects`, `Total/Published/Draft Properties`, `Pending/Approved/Rejected Submissions`, `New/Closed Enquiries`), plus recent submissions, enquiries, properties, and audit logs. |
| `/admin/projects` | `AdminProjectsPage.tsx` | Create/edit/publish/delete projects via multi-tab `ProjectFormModal.tsx`, preview in `ProjectDetailsTemplate`, upload media/PDFs to Firebase Storage, and manage role/user edit permissions (`ProjectPermissionsModal`, `AdminPermissionsOverviewModal`). |
| `/admin/submissions` | `AdminSubmissionsPage.tsx` | Filterable landowner intake queue (`sellerSubmissions`) with status updates (Approve/Reject) and one-click conversion into draft/published property listings with duplicate protection. |
| `/admin/properties` | `AdminPropertiesPage.tsx` | Inventory table & `PropertyFormModal.tsx` supporting publish gates, verified badges, featured flags, and sold status toggles. |
| `/admin/enquiries` | `AdminEnquiriesPage.tsx` | Unified management for property/project buyer enquiries (`inquiries`) and general messages (`contactMessages`) with status tracking and notes. |
| `/admin/locations` | `AdminLocationsPage.tsx` | Dual management panels for `Approved Locations` and `Property Categories` (active/inactive toggles + creation). |
| `/admin/content` | `AdminContentPage.tsx` | Live CMS editor for brand copy, hero headline/subheadline, about copy, contact phone/email/address, office hours, popular locations, and featured property IDs (syncs `websiteContent/main`, `websiteContent/site`, and legacy `siteSettings/main`). |
| `/admin/data-cleanup` | `AdminDataCleanupPage.tsx` | Duplicate detection scanner across collections (`properties`, `projects`, `locations`, `categories`, `sellerSubmissions`) with safe inspection and cleanup controls. |

---

## 9. UX Patterns, Accessibility & Validation Rules

1. **Keyboard Focus Contrast**:
   - Light surfaces enforce `outline: 2px solid #0C2D6B; outline-offset: 2px;` on `:focus-visible`.
   - Dark footer enforces `.site-footer a:focus-visible, .site-footer button:focus-visible { outline: 2px solid #F47C1C; outline-offset: 2px; }`.
2. **Contrast & Color Safety**:
   - Amber Orange (`#F47C1C`) surfaces always carry Slate (`#1F2937`) foreground text — never white.
   - Price pills pair `#FEF3E9` surface with `#9A3412` text.
   - Deep Navy (`#0C2D6B` / `#071A40`) surfaces use `#FFFFFF`, `#E2E8F0`, `#CBD5E1`, or `#F47C1C` text/icons — never dark plum or dark navy ink.
3. **Input Validation & Error Recovery (`src/utils/validation.ts`)**:
   - Validates on blur, re-validates cleared errors on change, and validates all fields on submit.
   - `focusFirstInvalidField` automatically moves keyboard focus to the top-most invalid input.
   - `validateIndianMobile` normalizes `10`-digit Indian numbers across spaces, hyphens, `0`, `+91`, and `0091` prefixes.
   - `submitLockRef` prevents duplicate concurrent form submissions across all public and admin forms.
4. **Resilient Media & States**:
   - `ResilientImage` provides graceful fallbacks when external/remote media is unavailable.
   - Loading states render structural skeleton cards (`animate-pulse`) to minimize cumulative layout shift (CLS).
   - Route transitions reset scroll via `<ScrollToTop />` (`window.scrollTo(0, 0)`).
5. **URL & Link Security (`src/utils/urlSecurity.ts`)**:
   - All `tel:`, `mailto:`, Google Maps, and admin redirect URLs pass through dedicated sanitizers (`sanitizeTelHref`, `sanitizeMailtoHref`, `sanitizeAdminRedirectPath`).
