# PRIME HOUSING & PROPERTIES — Complete Frontend, Pages, Components & UI Specification

Comprehensive frontend architecture reference for **PRIME HOUSING & PROPERTIES** (`https://primehousing.co.in`), documenting the exact routes, design tokens, typography, layouts, **18 pages** (9 public + 9 admin), **40 components**, hooks, and client-side UX rules in the current codebase.

---

## Table of Contents

1. [Tech Stack, Entry Points & Routing](#1-tech-stack-entry-points--routing)
2. [Design System, Colour Tokens & Typography](#2-design-system-colour-tokens--typography)
3. [Global Layout Containers & Responsive Grid Rules](#3-global-layout-containers--responsive-grid-rules)
4. [Navigation Chrome & Layouts](#4-navigation-chrome--layouts)
5. [Public Pages — Full Page & Section Details](#5-public-pages--full-page--section-details)
6. [Admin Portal Pages — Full Page Details](#6-admin-portal-pages--full-page-details)
7. [Complete Components Directory (All 40 Components)](#7-complete-components-directory-all-40-components)
8. [Client Hooks, Local Storage, Validation & Media Assets](#8-client-hooks-local-storage-validation--media-assets)

---

## 1. Tech Stack, Entry Points & Routing

### Frontend Stack (`package.json`)
- **Framework**: React `19.0.1` + TypeScript
- **Bundler**: Vite `8.3.0` (`@vitejs/plugin-react` `6.1.1`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite` `4.3.3`) configured via `@theme` in `src/index.css`
- **Routing**: `react-router-dom` `7.18.5` (`BrowserRouter`, `Routes`, `Route`, `NavLink`, `Link`, `Outlet`)
- **Icons**: `lucide-react` `0.546.0` + inline SVGs for brand/social/plot-size marks
- **Animations**: Custom CSS keyframes (`fade-up`, `modal-in`) + `motion` `12.23.24`

### Application Entry Points
- **`index.html`**:
  - Loads Google Fonts: `DM Sans`, `Fraunces`, `JetBrains Mono`, `Manrope`
  - Default `<body class="bg-[#FFF8F1] text-[#1F2937] antialiased selection:bg-[#0C2D6B] selection:text-white">`
  - PWA manifest (`/manifest.json`), favicons (`/favicon.ico`, `/favicon.svg`, `/favicon-16x16.png`, `/favicon-32x32.png`, `/apple-touch-icon.png`), OpenGraph & Twitter card meta tags
- **`src/main.tsx`**: Mounts `<App />` and imports `./index.css`
- **`src/App.tsx`**: Wraps `<BrowserRouter>` inside `<AdminAuthProvider>`, renders `<ScrollToTop />` (`window.scrollTo(0, 0)` on `pathname` change), and defines all routes:

| Path | Layout / Guard | Page Component | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `PublicLayout` | `HomePage` | Landing page, hero search, verticals, featured projects & plots, about, FAQs |
| `/properties` | `PublicLayout` | `PropertiesPage` | Filterable, searchable, paginated resale plot & property catalogue |
| `/properties/:id` | `PublicLayout` | `PropertyDetailsPage` | Full property detail page, gallery, specs, map, EMI calculator, enquiry/visit desk |
| `/projects` | `PublicLayout` | `ProjectsPage` | Directory of all published plotted developments |
| `/projects/:slug` | `PublicLayout` | `ProjectDetailsPage` | Dedicated layout project showcase microsite (`ProjectDetailsTemplate`) |
| `/submit-land` | `PublicLayout` | `SubmitLandPage` | Private landowner property submission form with photo uploads |
| `/about` | `PublicLayout` | `AboutPage` | Company history (Est. 2013), founders, vision/mission, services, FAQs, social links |
| `/contact` | `PublicLayout` | `ContactPage` | Office address, direct contacts, contact enquiry form, interactive Google Map |
| `/*` (under `PublicLayout`) | `PublicLayout` | `NotFoundPage` | 404 fallback page with links back to Home and Properties |
| `/admin/login` | Standalone | `AdminLoginPage` | Email/password Firebase Auth sign-in page for staff |
| `/admin` | `AdminGuard` + `AdminLayout` | `AdminDashboardPage` | Overview metrics, recent submissions, enquiries, properties, audit logs |
| `/admin/submissions` | `AdminGuard` + `AdminLayout` | `AdminSubmissionsPage` | Review, approve/reject, or convert landowner submissions into listings |
| `/admin/properties` | `AdminGuard` + `AdminLayout` | `AdminPropertiesPage` | Manage property inventory (create, edit, publish, feature, sold toggle, delete) |
| `/admin/projects` | `AdminGuard` + `AdminLayout` | `AdminProjectsPage` | Manage plotted projects, media/PDFs, preview, and edit permissions |
| `/admin/enquiries` | `AdminGuard` + `AdminLayout` | `AdminEnquiriesPage` | Manage property/project buyer enquiries and contact messages |
| `/admin/locations` | `AdminGuard` + `AdminLayout` | `AdminLocationsPage` | Manage approved locations and property categories |
| `/admin/content` | `AdminGuard` + `AdminLayout` | `AdminContentPage` | CMS editor for brand copy, hero text, contact info, featured IDs, testimonials |
| `/admin/data-cleanup` | `AdminGuard` + `AdminLayout` | `AdminDataCleanupPage` | Duplicate audit & cleanup across Firestore collections |

---

## 2. Design System, Colour Tokens & Typography

Defined in `src/index.css` (`:root` + `@theme`) and `src/constants/brand.ts`.

### Brand & Contact Constants (`src/constants/brand.ts`)
- **Brand Name**: `PRIME HOUSING & PROPERTIES` (short: `PRIME HOUSING`)
- **Logo URL (`OFFICIAL_LOGO_URL`)**: Firebase Storage `logo.png` URL (`referrerPolicy="no-referrer"` on `<img>`)
- **Phone / WhatsApp**: `+91 90424 61234` (`919042461234`, helper `buildWhatsAppUrl(message)`)
- **Social Links**:
  - Facebook: `https://www.facebook.com/primehousingproperties`
  - Instagram: `https://www.instagram.com/primehousing.properties`

### Colour Palette Tokens (`src/index.css`)

| Role | Token | Hex | UI Usage |
| :--- | :--- | :--- | :--- |
| **Navy Primary** | `--brand-primary` / `--color-brand-navy` | `#0C2D6B` | `h2` headings, primary buttons, footer-like banners, Submit Land header button, active nav state |
| **Navy Hover** | `--color-brand-navy-hover` | `#092252` | Primary Navy button hover & card title hover |
| **Navy Deep** | `--color-brand-navy-deep` | `#071A40` | Hero dark overlay, `Footer`, `AdminLoginPage` backdrop, `ProjectDetailsTemplate` dark bands, modal backdrops (`#071A40/60–92`) |
| **Navy Surface** | `--color-brand-navy-surface` | `#163D85` | Dark-section icon boxes, card hover fills, QR box inside `ProjectDetailsTemplate` |
| **Navy Tint** | `--color-brand-navy-tint` | `#EEF3FA` | Phone badge fill, image placeholder surface, outline button hover fill |
| **Amber Orange** | `--brand-orange` / `--color-brand-orange` | `#F47C1C` | `Enquire Now` CTA buttons, `Featured` card badge, dark-section eyebrows & accents, footer headings/icons, focus outline on dark surfaces |
| **Amber Hover** | `--color-brand-orange-hover` | `#DF6B0E` | Amber CTA hover |
| **Orange Tint & Ink** | `--color-brand-orange-tint` | `#FEF3E9` + `#9A3412` | Price pills on `PropertyCard`, `ProjectCard`, and `PropertyDetailsPage` (`border-[#F47C1C]/35`) |
| **Royal Teal** | `--brand-teal` / `--color-brand-teal` | `#0F766E` | Eyebrows on light surfaces, category tags, approval badges, location icons, `View all` links |
| **Teal Tint** | `--color-brand-teal-tint` | `#EBF7F5` | Icon badge backgrounds, approval pills, filter chips, privacy card, success confirmation boxes |
| **Plum Accent** | `--brand-plum` / `--color-brand-plum` | `#8A0257` | Catalog `SearchPanel` active focus ring and active budget pill |
| **Canvas Cream** | `--background` / `--color-canvas` | `#FFF8F1` | Global page background, Admin main workspace, alternating light sections, inset spec tiles |
| **Pure White** | `--surface` / `--color-surface` | `#FFFFFF` | Cards, forms, sticky header (`bg-white/95`), modals, alternating full-width bands |
| **Ink Primary** | `--text-primary` / `--color-ink` | `#1F2937` | Body copy and **mandatory dark text colour on `#F47C1C` orange buttons/badges** |
| **Ink Secondary / Muted** | `--color-ink-secondary` / `--color-ink-muted` | `#374151` / `#4B5563` | Form labels, nav links, descriptions, metadata |
| **Borders** | `--color-border-subtle` / `--color-border-input` | `#E7E0D8` / `#D1C9BF` | Card borders, section hairlines, form inputs |

### Typography Scale
- **Display Serif (`--font-display` / `.font-display`)**: `"Fraunces", Georgia, serif` — applied to `h1`, `h2`, modal titles, and card headings.
- **UI Sans (`--font-sans`)**: `"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif` — base `html` font for nav, forms, paragraphs, buttons.
- **Project Template Sans (`HEADING_FONT`)**: `'Manrope', 'DM Sans', sans-serif` — bold geometric headings inside `ProjectDetailsTemplate`.
- **Monospace (`--font-mono` / `font-mono`)**: `"JetBrains Mono", ui-monospace, monospace` — property Reference IDs (`propertyRef`), enquiry IDs, project approval numbers, step indices (`01`, `02`, `03`).
- **Numeric Alignment (`.tabular-nums`)**: `font-variant-numeric: tabular-nums` — prices, area sizes, plot counts, phone numbers, dashboard metrics.

### Animations & Focus Rules
- `.animate-fade-up`: `0.5s cubic-bezier(0.22, 1, 0.36, 1)` vertical fade entrance (`translateY(14px)` -> `0`).
- `.animate-modal-in`: `0.25s cubic-bezier(0.22, 1, 0.36, 1)` modal pop-in (`translateY(10px) scale(0.98)` -> `1`).
- `@media (prefers-reduced-motion: reduce)` disables both animations.
- `:focus-visible`: `2px solid #0C2D6B` on light surfaces; `2px solid #F47C1C` inside `.on-dark` and `.site-footer`.

---

## 3. Global Layout Containers & Responsive Grid Rules

Defined in `src/index.css`:
- **`.full-width-section`**: `width: 100%; max-width: none;` — used for full-bleed bands (`white`, `#FFF8F1`, `#071A40`, `#0C2D6B`).
- **`.page-container`**: Centered max-width container (`max-width: 1440px`, `margin-inline: auto`):
  - Mobile (`< 768px`): `calc(100% - 32px)` (16px gutter each side)
  - Tablet (`768px – 1023px`): `calc(100% - 48px)` (24px gutter each side)
  - Desktop (`1024px – 1440px`): `calc(100% - 64px)` (32px gutter each side)
  - Wide (`>= 1441px`): `calc(100% - 80px)`, capped at `1440px`
- **`.no-scrollbar`**: Cross-browser utility hiding horizontal scrollbars on sticky project section jump bars.

---

## 4. Navigation Chrome & Layouts

### A. `PublicLayout` (`src/components/PublicLayout.tsx`)
- Root wrapper: `min-h-screen w-full flex flex-col bg-[#FFF8F1] text-[#1F2937]`.
- Loads `getPublicSiteContent()` and `getPublishedProjects()`, and subscribes to `PROJECTS_UPDATED_EVENT` so navbar menus update automatically when admin publishes/edits projects.
- Renders in order:
  1. `<Header />`
  2. `<main className="flex-1 w-full min-w-0"><Outlet /></main>`
  3. `<SocialSidebar />`
  4. `<Footer />`
  5. Quick General Enquiry `<Modal>` (`quickEnquiryOpen`) containing `<EnquiryForm mode="general" source="header-enquiry" showCategorySelect />`.

### B. `Header` (`src/components/Header.tsx`)
- **Surface**: `sticky top-0 z-40 h-[72px] bg-white/95 backdrop-blur-md border-b border-[#E7E0D8]`.
- **Left**: Brand logo linking to `/` (`h-11 w-auto object-contain`).
- **Center Desktop Navigation (`hidden lg:flex items-center gap-1.5`) — 4 Top-Level Items**:
  1. `Home` (`/`)
  2. `About` (`/about`)
  3. **`Properties`** dropdown button (highlighted active whenever `pathname` starts with `/properties` OR `/projects`):
     - Opens white rounded dropdown (`w-56 bg-white border-[#E7E0D8] rounded-xl shadow-lg p-1.5`) on hover or click:
       - **`Resale Plots`** -> `/properties`
       - **`Projects >`** (`ChevronRight`) -> opens nested right-side flyout (`left-full top-0 w-60`):
         - Lists all `publishedProjects` dynamically (`/projects/${proj.slug}`) with teal `Building2` icon
         - Fallback text (`No projects available yet`) if empty
         - Divider + **`View All Projects`** (`/projects`) in teal accent
  4. `Contact` (`/contact`)
- **Right Action Zone**:
  1. Phone badge (`hidden sm:inline-flex`, `bg-[#EEF3FA] text-[#0C2D6B] tabular-nums`, `tel:` link)
  2. **`Enquire Now`** button (`bg-[#F47C1C] hover:bg-[#DF6B0E] text-[#1F2937] font-semibold rounded-lg`) -> opens `Quick Enquiry` modal
  3. **`Submit Land`** button (`bg-[#0C2D6B] hover:bg-[#092252] text-white font-semibold rounded-lg`) -> links to `/submit-land`
  4. Mobile menu button (`lg:hidden size-10 border rounded-lg`) -> opens `<MobileNavigation />`

### C. `MobileNavigation` (`src/components/MobileNavigation.tsx`)
- Full-height right-aligned drawer (`max-w-xs`, backdrop `bg-[#071A40]/60 backdrop-blur-xs`, `Escape` key closes + locks body scroll).
- Mirror hierarchy inside `<nav>`: `Home`, `About Us`, collapsible **`Properties`** accordion -> **`Resale Plots`** (`/properties`) & nested collapsible **`Projects`** accordion (all published projects + `View All Projects`), `Contact`.
- Sticky footer panel (`bg-[#FFF8F1]`): Phone badge, `WhatsApp Advisory` link, orange `Enquire Now` button, navy `Submit Land` button.

### D. `SocialSidebar` (`src/components/SocialSidebar.tsx`)
- Desktop-only floating vertical pill (`hidden md:flex fixed right-3 top-1/2 -translate-y-1/2 z-40 rounded-2xl bg-white border-[#E7E0D8] shadow-[0_10px_28px_-6px_rgba(31,41,55,0.18)]`).
- Contains icon links for **WhatsApp** (`#25D366`), **Facebook** (`#1877F2`), and **Instagram** (`#E4405F`).

### E. `Footer` (`src/components/Footer.tsx`)
- Full-width deep navy (`on-dark bg-[#071A40] text-[#E2E8F0] border-t border-white/10`), `py-14`, 12-column responsive grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10`):
  - **Cols 1–4**: White-pill logo box, tagline, and social buttons (`Facebook`, `Instagram`, `WhatsApp`).
  - **Cols 5–6 ("Explore")**: `Home`, `About Us`, `Properties`, `Plotted Projects`, `Submit Land`, `Contact`.
  - **Cols 7–9 ("Property Categories")**: Pre-filtered category links (`Residential Plots`, `Villas & Estates`, `Agricultural & Farm Land`, `Commercial Plots`, `Joint Venture Holdings`).
  - **Cols 10–12 ("Advisory Office")**: Address, `tel:` Phone, `mailto:` Email, Office Hours.
- Bottom legal bar (`border-t border-white/10 py-5`): Copyright + `"Building Trust. Creating Value. Shaping Your Future."`.

### F. `AdminLayout` & `AdminGuard` (`src/components/AdminLayout.tsx`, `src/components/AdminGuard.tsx`)
- `AdminGuard` wraps `RequireAdmin` (blocks unauthenticated or unauthorized users and redirects to `/admin/login`).
- `AdminLayout` uses `#FFF8F1` canvas with a sticky `260px` desktop white sidebar (plus mobile slide-out drawer), sticky top bar with breadcrumb (`Admin / <Section>`) and signed-in admin name/email, footer links (`View Public Website` + `Sign Out`), and `max-w-[1440px]` main workspace.

---

## 5. Public Pages — Full Page & Section Details

### 1. `HomePage` (`src/pages/public/HomePage.tsx` — Route `/`)
Alternates deep navy, `#FFF8F1`, and `#FFFFFF` full-width sections in exact order:
1. **Hero Section + Centered Search Bar (`bg-[#071A40]`)**:
   - Background `heroEstateImg` covered by directional gradient scrim (`from-[#071A40]/92 via-[#0C2D6B]/78 to-[#0C2D6B]/55`).
   - Eyebrow tagline (`content.tagline`), Display `<h1>` (`heroHeadline`, default `"Find the Right Land for Your Future."`), subheadline (`heroSubheadline`).
   - `<HeroSearch />` rendering `<SearchPanel variant="hero" />` (`w-3/4 mx-auto` white floating keyword search box with burnt-orange `Search Properties` button) + optional right-aligned `Featured Project: <name>` pill linking to `/projects/:slug`.
2. **Property Verticals Showcase (`#FFF8F1`)**: `<PropertyCategoryShowcase />` — 4-column visual grid (`Residential Plots`, `Villas & Independent Homes`, `Farm & Agricultural Land`, `Apartments & Commercial`) with live published counts.
3. **Featured Approved Projects (`#FFFFFF`)**: `<FeaturedProjects limit={3} />` — 3-column grid of published `ProjectCard` components + `Site Visit` modal trigger.
4. **Featured Properties (`#FFF8F1`)**: Header with `Featured` vs. `Saved (N)` toggle pill + `View all properties` link, followed by 4-column `<PropertyGrid />` (up to 4 cards, pulse skeletons while loading, empty/saved prompts, opens `<EnquiryModal />`).
5. **Popular Locations (`#FFFFFF`)**: `Regional Coverage` header + 4-column responsive grid (`up to 8` active locations) with teal `MapPin`, plot count badge, and link to `/properties?location=...`.
6. **Recently Viewed Properties (`#FFF8F1`)**: `<RecentlyViewed />` — conditional section (shown only when `localStorage` history exists).
7. **About, Leadership, Why Choose Us & Approval Verification (`#FFFFFF`)**:
   - Top `5/7` split: Square portrait card (`Mr. M. Senthil Kumar (B.Tech) & Mr. M. Thomas (MBA)`, Founders · Est. 2013) + Company narrative (`Building Trust. Creating Value. Shaping Your Future.`) + `Read Our Story` & `Contact Our Team` buttons.
   - Middle 4-column **Why Choose** grid (`Experience Since 2013`, `700+ Satisfied Clients`, `Specialized Expertise`, `Customer-First Service`).
   - Bottom `#FFF8F1` container: **Our Documentation & Approval Verification Checklist** (3 numbered steps: `01 DTCP / CMDA Layout Approval`, `02 Parent Deed & EC Chain`, `03 Patta, Chitta & Survey Sketch`).
8. **Buyer FAQs (`#FFF8F1`)**: `<BuyerFaqSection />` — centered 5-item accordion (first item expanded by default).
9. **Client Testimonials (`#FFFFFF`)**: `<TestimonialsSection />` — renders only if `content.testimonials` has published items.
10. **Landowner CTA Banner (`#0C2D6B`)**: `<CtaBanner />` (`Sell Your Plots` -> `/submit-land`, `Contact Our Team` -> `/contact`).
- Plus sticky `<CompareProperties />` bar & `<EnquiryModal />`.

### 2. `PropertiesPage` (`src/pages/public/PropertiesPage.tsx` — Route `/properties`)
- Syncs 11 query parameters with URL (`q`, `location`, `district`, `type`, `approval`, `availability`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `sort`, `saved`, `page`).
- **Top White Band**: `<Breadcrumb />`, heading (`Browse Available Properties & Land`), `<PropertySearchBar />`, and `<PropertyFilterPanel />` (Budget presets, `Saved (N)` toggle, expandable `More Filters` 8-field drawer).
- **Results Band (`#FFF8F1`)**: Live range counter (`Showing X–Y of Z verified properties`), removable active filter chips, `Clear all` button, 4-column `<PropertyGrid />` (`8` items/page), pagination controls (`Prev`, numbered buttons, `Next` scrolling smoothly to `resultsTopRef`), `<RecentlyViewed />`, `<CompareProperties />`, and `<EnquiryModal />`.

### 3. `PropertyDetailsPage` (`src/pages/public/PropertyDetailsPage.tsx` — Route `/properties/:id`)
- **Top White Summary Band**: `<Breadcrumb />`, status & type pills (`propertyRef`, `propertyType`, `Available`/`Sold`/`Under Negotiation`, `<ApprovalBadge />`), `<h1>` title & location, right-aligned amber price box (`formatCurrency` + `≈ Rate / sq.ft`), `<FavouriteButton variant="button" />`, `Compare` toggle, and `Book Site Visit` button.
- **Main `12`-Column Content (`8/4` Split)**:
  - **Left 8 Cols**: `<PropertyGallery />` (carousel + thumbnails + fullscreen lightbox), `<PropertySpecifications />` (8-tile spec grid), `About This Property` (description, address, road access, approval documentation, 2-column `Key Highlights`), `<LocationMap />`, and `<EMICalculator />` (if price > 0).
  - **Right 4 Cols (Sticky Desktop Desk)**: Tabbed `Send Enquiry` (`<EnquiryForm mode="property" />`) vs. `Site Visit` (`<SiteVisitForm compact />`) + `Call Desk` `tel:` button + `<WhatsAppButton variant="outline" />`.
- Bottom: `<RecentlyViewed excludeId={property.id} />` + `<CompareProperties />`.

### 4. `ProjectsPage` (`src/pages/public/ProjectsPage.tsx` — Route `/projects`)
- Subscribes to `PROJECTS_UPDATED_EVENT`.
- **Top White Band**: `<Breadcrumb />`, `Approved Plotted Communities` eyebrow, `Plotted Developments & Layouts` H1.
- **Project Grid**: 3-column grid of `<ProjectCard />` (pulse skeletons when loading; empty-state box if none published).
- Bottom `<CtaBanner />` + `Book Site Visit` `<Modal>` wrapping `<SiteVisitForm project={visitProject} />`.

### 5. `ProjectDetailsPage` (`src/pages/public/ProjectDetailsPage.tsx` — Route `/projects/:slug`)
- Loads `getProjectBySlug(slug)` + `getPublicSiteContent()`, updates dynamic `<title>` and `<meta name="description">`, renders skeleton / not-found state or delegates to `<ProjectDetailsTemplate />`:
  - **Sections rendered by `ProjectDetailsTemplate`**:
    1. Optional Sticky Admin Preview Top Bar (`isPreview`)
    2. Full-bleed Dark Hero (`#071A40` gradient over hero image, approval/category badge, accented H1, approval/RERA numbers, `Plot View`, `Google Maps`, `Brochure` CTAs)
    3. Sticky Horizontal Anchor Jump Strip (`Overview`, `Amenities`, `Pricing`, `Location & Map`, `Layout & Docs`, `Enquiry`)
    4. 4-Column Quick Facts Strip (`Property Type`, `Plot Sizes`, `Category`, `Project Status`)
    5. Project Overview 2-Column Split (photo + floating `#071A40` plot count badge + highlights + `Get Project Details` CTA)
    6. Project At A Glance (`#071A40` dark stat cards)
    7. Project Amenities (`#FFF8F1` 3-column image cards resolved via `amenityImageResolver`)
    8. Why Choose This Project (numbered highlights + promo flyer/visual)
    9. Pricing & Plot Specifications (`#FFF8F1` features + `#071A40` pricing card)
    10. Location Advantage, Route Map & QR Code (`#071A40` split with travel times + map/QR visuals)
    11. Layout Plan, Key Plan & Downloadable Documents (`#FFF8F1` image preview + PDF download grid)
    12. Direct Project Enquiry Section (`#071A40` office contacts + white enquiry form `#enquiry`)

### 6. `SubmitLandPage` (`src/pages/public/SubmitLandPage.tsx` — Route `/submit-land`)
- **Top White Header**: `<Breadcrumb />`, `Resale Plots` eyebrow, `Submit Land or Plots for Verification` H1.
- **Main `8/4` Split**:
  - **Left 8 Cols (`<form noValidate>`)**:
    1. *Owner details*: Landowner Full Name (`*`), 10-digit Indian Mobile (`*`), Email (optional).
    2. *Land details*: Primary Location (`*` populated from Firestore active locations + `Other`), District/Town/Village (`*`), Property Type (`*`), Land Area + Unit (`Acres | Perches | Sq. Ft. | Hectares`), Expected Price (`₹` with live `Lakhs/Crore` hint), Road Access, Approval/Title Details.
    3. *Anything else?*: Property Description (`*`, 20–2000 chars), multi-photo dropzone (`max 6`, JPG/PNG/WebP <= 5 MB each, instant previews + delete), Additional Notes, mandatory authorization Consent checkbox, double-submit lock (`submitLockRef`).
  - **Right 4 Cols (Sticky Sidebar)**: Teal privacy guarantee box (`Your details stay private`) + 3-step numbered process card (`1 Private Intake`, `2 Document Check`, `3 Curated Publication`).
- **Success State**: Confirmation card displaying unique submission reference ID and quick reset/return actions.

### 7. `AboutPage` (`src/pages/public/AboutPage.tsx` — Route `/about`)
- **7 Alternating Bands**:
  1. White Hero Intro (`7/5` split): Est. 2013 story, founders `Mr. M. Senthil Kumar (B.Tech)` & `Mr. M. Thomas (MBA)`, 3 Core Verticals, promo flyer + `2013 / 700+ / 3` stat bar.
  2. `#FFF8F1` Our Story & Founders Leadership (`5/7` split with founder portrait & MT monogram card).
  3. `#FFFFFF` Vision & Mission (`5/7` split cards with checklist).
  4. `<FeaturedProjects />` (`Our Plotted Developments`).
  5. `#FFF8F1` Our Expertise (3 vertical cards: `01 Land Aggregation`, `02 Layout Development`, `03 Resale Plot Buying & Selling`) + `Approval & Title Due Diligence` box.
  6. `#FFFFFF` Why Choose PRIME HOUSING (6 numbered cards + official logo badge).
  7. `<BuyerFaqSection />` + conditional `<TestimonialsSection />` + `#0C2D6B` Blueprint Grid CTA Banner + `#FFFFFF` Connect With Us (`Facebook` & `Instagram` cards).

### 8. `ContactPage` (`src/pages/public/ContactPage.tsx` — Route `/contact`)
- White header (`Advisory Desk`, `Contact PRIME HOUSING & PROPERTIES`), followed by `<ContactSection content={content} />` (`5/7` split: direct phone/email/address/hours office card + validated contact message form) and full-width `<LocationMap title="Visit Our Office" />`.

### 9. `NotFoundPage` (`src/pages/public/NotFoundPage.tsx` — Fallback Route)
- Centered empty-state layout with `404 · Not Found` monospace badge, H1, and `Back to home` / `Browse properties` buttons.

---

## 6. Admin Portal Pages — Full Page Details

All `/admin/*` pages (except `/admin/login`) render inside `AdminGuard` -> `AdminLayout`.

| Page Component | Route | Key UI & Capabilities |
| :--- | :--- | :--- |
| **`AdminLoginPage`** | `/admin/login` | Full-bleed `#071A40` backdrop, centered white auth card, logo, `Administrator Portal` teal badge, validated email/password Firebase login, return link to public site. |
| **`AdminDashboardPage`** | `/admin` | Quick-action toolbar, 10 `tabular-nums` metric cards (Projects, Properties, Submissions, Enquiries), plus 4 summary feeds: Latest Landowner Submissions, Recent Buyer Enquiries, Recently Added Properties, Recent Activity audit logs. |
| **`AdminProjectsPage`** | `/admin/projects` | Search/status filter bar, project table/cards, Create/Edit via `<ProjectFormModal />`, live preview via `<ProjectDetailsTemplate isPreview />`, publish/archive toggles, and role/user permissions via `<ProjectPermissionsModal />` & `<AdminPermissionsOverviewModal />`. |
| **`AdminSubmissionsPage`** | `/admin/submissions` | Filterable landowner intake queue (`pending`, `approved`, `rejected`), detail review modal with uploaded owner photos, status actions, and one-click conversion into a Property listing (with duplicate check). |
| **`AdminPropertiesPage`** | `/admin/properties` | Inventory table with search, status/featured filters, Create/Edit `<PropertyFormModal />`, quick `Published`/`Sold`/`Featured` toggles, and `<ConfirmDialog />` delete flow. |
| **`AdminEnquiriesPage`** | `/admin/enquiries` | Dual-tab inbox for Property/Project Buyer Enquiries (`inquiries`) and General Contact Messages (`contactMessages`) with status updates, internal advisor notes, and detail modal. |
| **`AdminLocationsPage`** | `/admin/locations` | Side-by-side panels for **Approved Locations** (add, edit, district mapping, active toggle, delete) and **Property Categories** (add, active toggle, delete). |
| **`AdminContentPage`** | `/admin/content` | Live CMS form organized into Brand & Hero Copy, About & Contact Info, and Featured Property IDs / Popular Locations / Testimonials editor (syncs `websiteContent/main`, `websiteContent/site`, `siteSettings/main`). |
| **`AdminDataCleanupPage`** | `/admin/data-cleanup` | Automated duplicate & orphan asset scanner across collections (`properties`, `projects`, `locations`, `categories`, `sellerSubmissions`) with diff preview and safe batch cleanup confirmation. |

---

## 7. Complete Components Directory (All 40 Components)

### Layout, Chrome & Navigation (6)
- `PublicLayout.tsx`: Public app shell (`Header`, `<Outlet />`, `SocialSidebar`, `Footer`, Quick Enquiry modal).
- `Header.tsx`: Sticky 72px navbar (`Home`, `About`, `Properties` -> `Resale Plots` + `Projects` flyout, `Contact`) + Phone, `Enquire Now`, `Submit Land`.
- `MobileNavigation.tsx`: Slide-over mobile drawer mirroring the desktop `Properties` -> `Resale Plots` & `Projects` tree.
- `Footer.tsx`: 4-zone dark footer (`#071A40`) with logo badge, links, property categories, and advisory contact details.
- `SocialSidebar.tsx`: Desktop right-edge floating WhatsApp, Facebook, and Instagram quick-action dock.
- `AdminLayout.tsx`: 260px sidebar + responsive mobile drawer + top breadcrumb header for `/admin/*`.

### Home, Catalogue & Search (11)
- `HeroSearch.tsx`: Hero wrapper combining `<SearchPanel variant="hero" />` and the right-aligned Featured Project pill.
- `SearchPanel.tsx`: Dual-mode (`hero` | `catalog`) keyword, location, category, quick-budget, and expandable 6-field advanced search form.
- `PropertySearchBar.tsx`: Top catalogue search strip syncing keyword, location, and category with URL params.
- `PropertyFilterPanel.tsx`: Catalogue filter toolbar (`Any Budget`–`₹1Cr+` chips, `Saved` shortlist button, collapsible `More Filters` 8-control panel).
- `PropertyCategoryShowcase.tsx`: 4-card vertical showcase (`Residential Plots`, `Villas`, `Agricultural`, `Commercial`) with live listing counts.
- `FeaturedProjects.tsx`: Configurable 3-column plotted project grid + integrated `Book Site Visit` modal.
- `PropertyCard.tsx`: Exports `PropertyCard`, `PropertyCardSkeleton`, and `PropertyGrid` (`3` or `4` columns) with status/featured badges, compare & favourite buttons, `ApprovalBadge`, amber price pill, `View Details`, and `Enquire`.
- `ProjectCard.tsx`: Plotted project card with 16:10 cover image, approval & status badges, starting price, total/size stats, `Explore Project`, and `Site Visit`.
- `BuyerFaqSection.tsx`: 5-question interactive FAQ accordion on approvals, title checks, site visits, loans, and selling land.
- `TestimonialsSection.tsx`: Conditional 3-column client quote grid rendered when CMS testimonials exist.
- `SectionPrimitives.tsx`: Shared `Eyebrow`, `SectionHeading`, `Breadcrumb`, and `CtaBanner` UI building blocks.

### Property & Project Detail Features (12)
- `ProjectDetailsTemplate.tsx`: Full 12-band dynamic layout microsite renderer (also supports `isPreview` mode from Admin).
- `PropertyGallery.tsx`: 16:10 multi-photo viewer with prev/next arrows, counter badge, thumbnail strip, and fullscreen lightbox modal.
- `PropertySpecifications.tsx`: 8-cell specification grid (`Reference ID`, `Category`, `Total Area`, `Rate / Sq. Ft.`, `District`, `Town`, `Approvals`, `Status`).
- `LocationMap.tsx`: Address/GPS header card + Google Maps external link + responsive embedded iframe (`21:9` / `16:9`).
- `EMICalculator.tsx`: Interactive 4-slider plot/home loan calculator (`Property Value`, `Down Payment %`, `Interest Rate %`, `Tenure Years`) showing Monthly EMI, Principal, Interest, and Total Payable.
- `CompareProperties.tsx`: Floating `#071A40` comparison bar (bottom-left, up to 3 listings) + side-by-side comparison table modal.
- `RecentlyViewed.tsx`: Conditional 4-card grid backed by `localStorage` browsing history with `Clear history`.
- `FavouriteButton.tsx`: Heart shortlist toggle in floating `icon` or full `button` variants.
- `ApprovalBadge.tsx`: Teal shield badge normalizing DTCP, CMDA, RERA, and Patta labels (`compact` and full modes).
- `ProjectIcon.tsx`: Icon mapper supporting 19 `lucide-react` amenity/connectivity icons (`PROJECT_ICON_OPTIONS`).
- `ResilientImage.tsx`: Safe image wrapper using `sanitizeImageUrl`, `referrerPolicy="no-referrer"`, and a clean `#EEF3FA` `Mountain` placeholder fallback on load failure.
- `WhatsAppButton.tsx`: Pre-filled `wa.me` chat trigger in `outline`, `solid`, and `floating` variants.

### Forms, Modals & Admin Controls (11)
- `Modal.tsx`: Accessible `role="dialog"` shell with `#071A40/65` backdrop, `Escape` key handler, scroll lock, and `.animate-modal-in`.
- `ConfirmDialog.tsx`: Destructive/standard confirmation modal used across admin delete/cleanup flows.
- `EnquiryForm.tsx`: Reusable validated enquiry form (`mode`: `property` | `project` | `general`, optional category dropdown).
- `EnquiryModal.tsx`: Modal triggered from property cards showing property summary, validated enquiry form, and WhatsApp fallback.
- `SiteVisitForm.tsx`: Guided site-visit scheduler with date picker (`min={todayIso}`) and mobile/email validation.
- `ContactSection.tsx`: Two-column (`5/7`) Office Details card + validated Contact Message form.
- `AdminGuard.tsx`: Thin wrapper around `RequireAdmin` protecting `/admin/*` routes.
- `PropertyFormModal.tsx`: Full create/edit modal for property listings (specs, pricing, coordinates, image uploads up to Firebase Storage, publish state).
- `ProjectFormModal.tsx`: Multi-section project editor covering basic info, descriptions, highlights, amenities, location advantages, route map/QR, documents/PDFs, SEO, and gallery assets.
- `ProjectPermissionsModal.tsx`: Per-project role and individual admin edit-lock manager.
- `AdminPermissionsOverviewModal.tsx`: Tabbed modal (`roles`, `projects`, `admins`) for inspecting RBAC rules, project locks, and managing admin registry members.

---

## 8. Client Hooks, Local Storage, Validation & Media Assets

### Buyer Persistence Hooks (`src/hooks/useBuyerTools.ts`)
Synced across components via `window` custom events and `storage` events (never triggers Firebase Auth/Firestore writes):
- `useFavourites()` -> `prime_housing_favourites_v1` (unlimited saved IDs)
- `useCompareProperties()` -> `prime_housing_compare_v1` (max `3` IDs; FIFO replacement when adding a 4th)
- `useRecentlyViewed()` -> `prime_housing_recent_v1` (max `8` IDs, newest first)

### Client Formatting, Validation & Security (`src/utils/*`)
- **`validation.ts`**: `validateIndianMobile` (normalizes `0`/`+91`/`0091` to 10 digits), `validateEmail`, `validateTextLength`, `validatePositiveNumber`, `validatePriceRange`, `validateAreaRange`, `validateLatitude`/`Longitude`, `validateEnum`, `validateFileCount`, `validateBooleanConsent`, `focusFirstInvalidField`.
- **`formatters.ts`**: `formatCurrency` (`₹` Indian grouping), `formatCompactCurrency` (`Cr` / `L`), `formatArea`, `computePricePerSqFt`, `generateReference`.
- **`urlSecurity.ts`**: `sanitizeImageUrl`, `sanitizeSafeUrl`, `sanitizeCssBackgroundUrl`, `sanitizeTelHref`, `sanitizeMailtoHref`, `sanitizeAdminRedirectPath`.
- **`amenityImageResolver.ts`**: Maps project amenity titles/icons to curated local visual assets with automatic fallback levels.

### Local Media Registry (`src/assets/media.ts`)
Bundles 17 optimized JPEG assets imported directly by Vite (`heroEstateImg`, `heroPlotsSunset`, `founderSenthilkumar`, category photos, villa/agricultural/commercial/waterfront photos, `aboutOfficeImg`, and 6 amenity photos) plus static project flyers/layout images under `public/assets/projects/` and `public/assets/aistudio/`.
